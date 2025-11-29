// src/context/PlayerContext.jsx
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';

// Simple helper to load Spotify Web Playback SDK script
function loadSpotifySDK() {
  return new Promise((resolve, reject) => {
    if (window.Spotify) return resolve(window.Spotify);
    const id = 'spotify-sdk';
    if (document.getElementById(id)) {
      // wait until it exists
      const check = setInterval(() => {
        if (window.Spotify) {
          clearInterval(check);
          resolve(window.Spotify);
        }
      }, 200);
      setTimeout(() => { clearInterval(check); reject(new Error('Spotify SDK load timeout')); }, 10000);
      return;
    }
    const script = document.createElement('script');
    script.id = id;
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    script.onload = () => {
      // Spotify will call window.onSpotifyWebPlaybackSDKReady — wait briefly
      const check = setInterval(() => {
        if (window.Spotify) {
          clearInterval(check);
          resolve(window.Spotify);
        }
      }, 200);
      setTimeout(() => { clearInterval(check); reject(new Error('Spotify SDK ready timeout')); }, 10000);
    };
    script.onerror = () => reject(new Error('Spotify SDK failed to load'));
    document.head.appendChild(script);
  });
}

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const { auth } = useAuth();
  const token = auth?.access_token;
  const playerRef = useRef(null);
  const audioFallbackRef = useRef(null);
  const sdkUpdateIntervalRef = useRef(null);
  const previewUpdateIntervalRef = useRef(null);
  const isPlayingRef = useRef(false);
  const [deviceId, setDeviceId] = useState(null);
  const [connected, setConnected] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Update ref when isPlaying changes
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  const [currentTrack, setCurrentTrack] = useState(null); // track object or {uri, title, artists}
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [playbackMode, setPlaybackMode] = useState(null); // 'sdk' | 'preview' | null
  const [playbackError, setPlaybackError] = useState(null);
  const [userPremium, setUserPremium] = useState(null); // null = unknown, true = premium, false = free
  const [queue, setQueue] = useState([]); // Array of tracks
  const [currentIndex, setCurrentIndex] = useState(-1); // Current track index in queue
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off' | 'one' | 'all'
  const [likedTracks, setLikedTracks] = useState(new Set()); // Set of track IDs that are liked
  const [playlists, setPlaylists] = useState([]); // Array of user playlists

  // Refs to store latest values for use in event handlers
  const repeatRef = useRef(repeat);
  const currentTrackRef = useRef(currentTrack);
  const queueRef = useRef(queue);
  const currentIndexRef = useRef(currentIndex);
  const playTrackRef = useRef(null);
  const nextRef = useRef(null);
  const isManualNextRef = useRef(false); // Flag to prevent auto-next when manually clicking next

  // Update refs when values change
  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Check if user has Premium account
  useEffect(() => {
    if (!token) return;

    const checkPremium = async () => {
      try {
        const response = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const user = await response.json();
          setUserPremium(user.product === 'premium');
        }
      } catch (e) {
        console.warn('Could not check Premium status:', e);
      }
    };

    checkPremium();
  }, [token]);

  // Load liked tracks and playlists locally from localStorage on mount
  useEffect(() => {
    const savedLikes = localStorage.getItem('likedTracks');
    if (savedLikes) {
      setLikedTracks(new Set(JSON.parse(savedLikes)));
    }

    const savedPlaylists = localStorage.getItem('userPlaylists');
    if (savedPlaylists) {
      setPlaylists(JSON.parse(savedPlaylists));
    }
  }, []);

  // Load SDK and create player when token available
  useEffect(() => {
    if (!token) return;

    let mounted = true;
    let playerInstance = null;

    (async () => {
      try {
        const SpotifyCtor = await loadSpotifySDK();
        if (!mounted) return;

        playerInstance = new SpotifyCtor.Player({
          name: 'RhythmicTunes Player',
          getOAuthToken: cb => { cb(token); },
          volume,
        });

        playerRef.current = playerInstance;

        // Player events
        playerInstance.addListener('initialization_error', ({ message }) => console.error('init error', message));
        playerInstance.addListener('authentication_error', ({ message }) => console.error('auth error', message));
        playerInstance.addListener('account_error', ({ message }) => console.error('account error', message));
        playerInstance.addListener('playback_error', ({ message }) => console.error('playback error', message));

        let lastTrackId = null;
        let trackEndTimeout = null;

        // Helper function to handle track end for SDK mode - plays next immediately
        const handleTrackEndForSDK = () => {
          const currentRepeat = repeatRef.current;
          const currentTrackValue = currentTrackRef.current;
          const currentQueue = queueRef.current;
          const currentIdx = currentIndexRef.current;

          if (currentRepeat === 'one') {
            // Repeat current track immediately
            if (currentTrackValue && playTrackRef.current) {
              playTrackRef.current(currentTrackValue, null).catch(console.error);
            }
          } else if (currentQueue && currentQueue.length > 0 && currentIdx >= 0) {
            let nextIdx;
            if (currentRepeat === 'all') {
              nextIdx = (currentIdx + 1) % currentQueue.length;
            } else {
              nextIdx = currentIdx + 1;
            }

            if (nextIdx < currentQueue.length && playTrackRef.current) {
              // Update index and play immediately
              setCurrentIndex(nextIdx);
              playTrackRef.current(currentQueue[nextIdx], null).catch(console.error);
            } else {
              // No more tracks
              setIsPlaying(false);
              setPositionMs(0);
            }
          } else if (nextRef.current) {
            nextRef.current().catch(console.error);
          } else {
            setIsPlaying(false);
            setPositionMs(0);
          }
        };

        playerInstance.addListener('player_state_changed', (state) => {
          if (!state) {
            setIsPlaying(false);
            setPositionMs(0);
            setDurationMs(0);
            if (sdkUpdateIntervalRef.current) {
              clearInterval(sdkUpdateIntervalRef.current);
              sdkUpdateIntervalRef.current = null;
            }
            if (trackEndTimeout) {
              clearTimeout(trackEndTimeout);
              trackEndTimeout = null;
            }
            return;
          }

          const isNowPlaying = !state.paused;
          const wasPlaying = isPlayingRef.current; // Capture previous state
          setIsPlaying(isNowPlaying);
          isPlayingRef.current = isNowPlaying;
          setPositionMs(state.position);
          setDurationMs(state.duration);

          const track = state.track_window?.current_track;
          if (track) {
            const newTrackId = track.id;
            // Only update current track info, don't trigger auto-next
            if (lastTrackId !== newTrackId) {
              lastTrackId = newTrackId;
              setCurrentTrack({
                uri: track.uri,
                id: track.id,
                title: track.name,
                artists: track.artists?.map(a => a.name).join(', '),
                album: track.album?.name,
                image: track.album?.images?.[0]?.url,
              });
            }
          }

          // Detect track end (paused=true, position=0, and we were playing)
          // Note: Spotify SDK resets position to 0 and pauses when track ends
          if (state.paused && state.position === 0 && wasPlaying && !state.loading) {
            console.log('Track ended detected in SDK, triggering next...');
            handleTrackEndForSDK();
          }

          // Update position every second when playing (only if not paused)
          if (isNowPlaying && !sdkUpdateIntervalRef.current) {
            sdkUpdateIntervalRef.current = setInterval(async () => {
              if (playerRef.current) {
                try {
                  const currentState = await playerRef.current.getCurrentState();
                  // Only update if still playing
                  if (currentState && !currentState.paused) {
                    setPositionMs(currentState.position);
                  } else if (currentState && currentState.paused) {
                    // If paused, clear the interval
                    if (sdkUpdateIntervalRef.current) {
                      clearInterval(sdkUpdateIntervalRef.current);
                      sdkUpdateIntervalRef.current = null;
                    }
                  }
                } catch (e) {
                  // Ignore errors
                }
              }
            }, 1000);
          } else if (!isNowPlaying && sdkUpdateIntervalRef.current) {
            clearInterval(sdkUpdateIntervalRef.current);
            sdkUpdateIntervalRef.current = null;
          }
        });

        playerInstance.addListener('ready', ({ device_id }) => {
          setDeviceId(device_id);
          setConnected(true);
          console.info('Player ready on device:', device_id);
        });

        playerInstance.addListener('not_ready', ({ device_id }) => {
          console.info('Device went offline', device_id);
          setConnected(false);
        });

        await playerInstance.connect();
      } catch (e) {
        console.warn('Could not initialize Web Playback SDK:', e.message);
        // SDK failed — that's OK; we'll use fallback methods
      }
    })();

    return () => {
      mounted = false;
      if (sdkUpdateIntervalRef.current) {
        clearInterval(sdkUpdateIntervalRef.current);
        sdkUpdateIntervalRef.current = null;
      }
      if (playerRef.current) {
        try { playerRef.current.disconnect(); } catch { }
        playerRef.current = null;
      }
      if (audioFallbackRef.current) {
        try { audioFallbackRef.current.pause(); } catch { }
        audioFallbackRef.current = null;
      }
    };
  }, [token]); // re-run when token changes

  // Track HTMLAudio progress and duration
  useEffect(() => {
    if (!audioFallbackRef.current || playbackMode !== 'preview') return;

    const audio = audioFallbackRef.current;

    const updateProgress = () => {
      // Only update if audio is actually playing
      if (audio && !audio.paused && !audio.ended) {
        setPositionMs(audio.currentTime * 1000);
        if (audio.duration && !isNaN(audio.duration)) {
          setDurationMs(audio.duration * 1000);
        }
      }
    };

    const handleTimeUpdate = () => {
      // Only update when playing
      if (!audio.paused && !audio.ended) {
        updateProgress();
      }
    };

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDurationMs(audio.duration * 1000);
      }
    };

    const handleEnded = () => {
      // Immediately play next track when current track ends
      if (previewUpdateIntervalRef.current) {
        clearInterval(previewUpdateIntervalRef.current);
        previewUpdateIntervalRef.current = null;
      }

      const currentRepeat = repeatRef.current;
      const currentTrackValue = currentTrackRef.current;
      const currentQueue = queueRef.current;
      const currentIdx = currentIndexRef.current;

      if (currentRepeat === 'one') {
        // Repeat current track immediately
        if (currentTrackValue && playTrackRef.current) {
          playTrackRef.current(currentTrackValue, null).catch(console.error);
        } else if (audioFallbackRef.current && currentTrackValue?.preview_url) {
          audioFallbackRef.current.currentTime = 0;
          audioFallbackRef.current.play().catch(console.error);
          setIsPlaying(true);
        }
      } else if (currentQueue && currentQueue.length > 0 && currentIdx >= 0) {
        // Play next track from queue immediately
        let nextIdx;
        if (currentRepeat === 'all') {
          nextIdx = (currentIdx + 1) % currentQueue.length;
        } else {
          nextIdx = currentIdx + 1;
        }

        if (nextIdx < currentQueue.length && playTrackRef.current) {
          // Update index and play immediately
          setCurrentIndex(nextIdx);
          playTrackRef.current(currentQueue[nextIdx], null).catch(console.error);
        } else {
          // No more tracks
          setIsPlaying(false);
          setPositionMs(0);
        }
      } else if (nextRef.current) {
        // Fallback to next function
        nextRef.current().catch(console.error);
      } else {
        // Stop playback
        setIsPlaying(false);
        setPositionMs(0);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      // Start interval when playing starts
      if (!previewUpdateIntervalRef.current) {
        previewUpdateIntervalRef.current = setInterval(() => {
          if (audio && !audio.paused && !audio.ended) {
            updateProgress();
          }
        }, 1000);
      }
    };

    const handlePause = () => {
      setIsPlaying(false);
      // Clear interval when paused
      if (previewUpdateIntervalRef.current) {
        clearInterval(previewUpdateIntervalRef.current);
        previewUpdateIntervalRef.current = null;
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    // Start interval if already playing
    if (!audio.paused && !audio.ended) {
      previewUpdateIntervalRef.current = setInterval(() => {
        if (audio && !audio.paused && !audio.ended) {
          updateProgress();
        }
      }, 1000);
    }

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      if (previewUpdateIntervalRef.current) {
        clearInterval(previewUpdateIntervalRef.current);
        previewUpdateIntervalRef.current = null;
      }
    };
  }, [playbackMode]);

  // set volume (both state and SDK)
  const setVolume = async (v) => {
    setVolumeState(v);
    if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
      try { await playerRef.current.setVolume(v); } catch (e) { /* ignore */ }
    }
    if (audioFallbackRef.current) {
      audioFallbackRef.current.volume = v;
    }
  };

  // Use Spotify Web API to start playback on the created device (if available)
  // We'll call this only if deviceId is known (SDK connected)
  const startPlaybackOnDevice = async (accessToken, uris = []) => {
    if (!accessToken) throw new Error('No token');
    const url = deviceId
      ? `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`
      : `https://api.spotify.com/v1/me/player/play`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ uris }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error('start playback failed: ' + text);
    }
    return res;
  };

  // Fetch track details to get preview URL if not available
  const fetchTrackDetails = async (trackId) => {
    if (!token || !trackId) return null;
    try {
      const response = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const trackData = await response.json();
        return trackData.preview_url;
      }
    } catch (e) {
      console.warn('Failed to fetch track details:', e);
    }
    return null;
  };

  // Shuffle array helper
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // Cache track details for liked songs
  const cacheTrackDetails = (track) => {
    if (!track || !track.id) return;

    const cachedTracks = localStorage.getItem('cachedTrackDetails');
    const trackCache = cachedTracks ? JSON.parse(cachedTracks) : {};

    // Only cache if not already cached
    if (!trackCache[track.id]) {
      trackCache[track.id] = track;
      localStorage.setItem('cachedTrackDetails', JSON.stringify(trackCache));
    }
  };

  // public: play track (tries SDK -> fallback preview -> show message)
  const playTrack = async (track, tracksArray = null) => {
    // Store in ref for use in event handlers
    playTrackRef.current = playTrack;
    // track can be either a Spotify track object, or an object with {uri, preview_url, external_urls, id, name, artists}
    if (!track) return;

    // Stop all current playback first
    if (audioFallbackRef.current) {
      audioFallbackRef.current.pause();
      audioFallbackRef.current = null;
    }
    if (playerRef.current && playbackMode === 'sdk') {
      try {
        await fetch('https://api.spotify.com/v1/me/player/pause', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (e) {
        // Ignore pause errors
      }
    }
    
    setPlaybackError(null);

    // Cache track details for future use
    cacheTrackDetails(track);

    const trackObj = {
      uri: track.uri || (track.id ? `spotify:track:${track.id}` : null),
      id: track.id,
      title: track.name || track.title,
      artists: track.artists ? (Array.isArray(track.artists) ? track.artists.map(a => a.name).join(', ') : track.artists) : '',
      image: track.album?.images?.[0]?.url || track.image,
      preview_url: track.preview_url,
      is_local: track.id && String(track.id).startsWith('local-'),
    };

    setCurrentTrack(trackObj);

    // Update queue if tracksArray is provided (null means don't rebuild queue, use existing)
    if (tracksArray === null) {
      // Don't rebuild queue - just update current track (used for next/previous navigation)
      // Queue and index are already set correctly in next()/previous() functions
      // DO NOT update the index here - it's already correct
    } else if (tracksArray && Array.isArray(tracksArray) && tracksArray.length > 0) {
      const trackIndex = tracksArray.findIndex(t =>
        (t.id && track.id && t.id === track.id) ||
        (t.uri && trackObj.uri && t.uri === trackObj.uri)
      );

      if (trackIndex !== -1) {
        let newQueue = [...tracksArray];
        if (shuffle) {
          newQueue = shuffleArray(newQueue);
          const shuffledIndex = newQueue.findIndex(t =>
            (t.id && track.id && t.id === track.id) ||
            (t.uri && trackObj.uri && t.uri === trackObj.uri)
          );
          if (shuffledIndex !== -1) {
            setCurrentIndex(shuffledIndex);
          }
        } else {
          setCurrentIndex(trackIndex);
        }
        setQueue(newQueue);
      } else {
        // Track not in array, add to queue
        const newQueue = [trackObj, ...tracksArray];
        setQueue(newQueue);
        setCurrentIndex(0);
      }
    } else if (queue.length === 0) {
      // No queue, create one with just this track
      setQueue([trackObj]);
      setCurrentIndex(0);
    } else {
      // If we have a queue but track is not in it, try to find it
      const existingIndex = queue.findIndex(t =>
        (t.id && track.id && t.id === track.id) ||
        (t.uri && trackObj.uri && t.uri === trackObj.uri)
      );
      if (existingIndex !== -1) {
        setCurrentIndex(existingIndex);
      }
    }

    // If SDK is connected and we have a deviceId, attempt to play via Web API on that device
    // BUT only if it's NOT a local track
    if (playerRef.current && deviceId && token && !trackObj.is_local) {
      try {
        // prefer uri array for the API
        const uri = track.uri || (track.id ? `spotify:track:${track.id}` : null);
        if (!uri) throw new Error('No URI for track');
        await startPlaybackOnDevice(token, [uri]);
        setPlaybackMode('sdk');
        setIsPlaying(true);
        return;
      } catch (e) {
        console.warn('SDK playback failed, falling back to preview:', e.message);
        // continue to fallback
      }
    }

    // Try to get preview URL from track object or fetch it
    let previewUrl = track.preview_url;

    // If no preview URL in track object, try to fetch track details
    if (!previewUrl && track.id) {
      previewUrl = await fetchTrackDetails(track.id);
    }

    // Fallback: if preview_url exists, play via HTMLAudio
    if (previewUrl) {
      try {
        // Stop any currently playing audio
        if (audioFallbackRef.current) {
          audioFallbackRef.current.pause();
          audioFallbackRef.current = null;
        }

        const a = new Audio(previewUrl);
        a.volume = volume;
        audioFallbackRef.current = a;
        setPlaybackMode('preview');

        // Wait for audio to be ready (with timeout)
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Audio load timeout')), 10000);
          a.addEventListener('canplay', () => {
            clearTimeout(timeout);
            resolve();
          }, { once: true });
          a.addEventListener('error', (e) => {
            clearTimeout(timeout);
            reject(e);
          }, { once: true });
          a.load();
        });

        await a.play();
        setIsPlaying(true);
        setPositionMs(0);
        return;
      } catch (e) {
        console.warn('Preview play failed:', e.message);
        setPlaybackError('Preview playback failed. The preview may be unavailable or corrupted.');
        setPlaybackMode(null);
      }
    } else {
      // No preview URL available - provide helpful error message
      let errorMessage = 'This track does not have a preview available.';

      if (userPremium === false) {
        errorMessage += ' Full playback requires Spotify Premium.';
      } else if (userPremium === null) {
        errorMessage += ' Full playback may require Spotify Premium.';
      } else if (userPremium === true && !connected) {
        errorMessage += ' The Web Playback SDK is not connected. Please refresh the page.';
      } else {
        errorMessage += ' Full playback requires Spotify Premium and the Web Playback SDK.';
      }

      setPlaybackError(errorMessage);
      setPlaybackMode(null);
    }
  };

  const pause = async () => {
    if (playbackMode === 'preview' && audioFallbackRef.current) {
      audioFallbackRef.current.pause();
      setIsPlaying(false);
      return;
    }
    if (playbackMode === 'sdk' && playerRef.current && token) {
      try {
        await fetch('https://api.spotify.com/v1/me/player/pause', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsPlaying(false);
      } catch (e) {
        console.warn('pause failed', e);
      }
    }
  };

  const resume = async () => {
    if (playbackMode === 'preview' && audioFallbackRef.current) {
      try {
        await audioFallbackRef.current.play();
        setIsPlaying(true);
        return;
      } catch (e) {
        console.warn('Resume failed:', e);
      }
    }
    if (playbackMode === 'sdk' && playerRef.current && token) {
      try {
        await fetch('https://api.spotify.com/v1/me/player/play', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsPlaying(true);
      } catch (e) {
        console.warn('resume failed', e);
      }
    }
  };

  const next = async () => {
    // Store in ref for use in event handlers
    nextRef.current = next;

    // Prevent multiple rapid calls
    if (nextRef.current._isProcessing) {
      return;
    }
    nextRef.current._isProcessing = true;

    try {
      // Stop current playback first
      if (audioFallbackRef.current) {
        audioFallbackRef.current.pause();
        audioFallbackRef.current = null;
      }

      // If we have a queue, directly play next track from queue
      if (queue.length > 0 && currentIndex >= 0) {
        let nextIndex;
        if (shuffle) {
          // In shuffle mode, pick random track (but not the current one)
          do {
            nextIndex = Math.floor(Math.random() * queue.length);
          } while (nextIndex === currentIndex && queue.length > 1);
        } else {
          // Normal mode: just go to next index (only +1)
          nextIndex = currentIndex + 1;
          // If repeat all, wrap around
          if (nextIndex >= queue.length && repeat === 'all') {
            nextIndex = 0;
          } else if (nextIndex >= queue.length) {
            // No more tracks, stop
            setIsPlaying(false);
            setPositionMs(0);
            return;
          }
        }

        if (nextIndex < queue.length && nextIndex >= 0 && nextIndex !== currentIndex) {
          // Get the next track from current queue state
          const nextTrack = queue[nextIndex];
          if (nextTrack) {
            // Update index and play - use functional update to ensure we have latest state
            setCurrentIndex(nextIndex);
            // Play directly - pass null to prevent queue rebuild
            await playTrack(nextTrack, null);
            return;
          }
        }
      }

      // Fallback to Spotify API next (for SDK mode)
      if (playerRef.current && token && playbackMode === 'sdk') {
        try {
          await fetch('https://api.spotify.com/v1/me/player/next', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          });
          return;
        } catch (e) {
          console.warn('next failed', e);
        }
      }

      // If no next track available, stop playback
      setIsPlaying(false);
      setPositionMs(0);
    } finally {
      // Reset processing flag after a short delay
      setTimeout(() => {
        if (nextRef.current) {
          nextRef.current._isProcessing = false;
        }
      }, 300);
    }
  };

  const previous = async () => {
    if (previous._isProcessing) return;
    previous._isProcessing = true;

    try {
      if (positionMs > 3000) {
        await seek(0);
        return;
      }

      if (audioFallbackRef.current) {
        audioFallbackRef.current.pause();
        audioFallbackRef.current = null;
      }

      const currentIdx = currentIndexRef.current;
      const currentQueue = queueRef.current;

      if (currentQueue && currentQueue.length > 0 && currentIdx >= 0) {
        let prevIndex;

        if (shuffle) {
          do {
            prevIndex = Math.floor(Math.random() * currentQueue.length);
          } while (prevIndex === currentIdx && currentQueue.length > 1);
        } else {
          prevIndex = currentIdx - 1;
          if (prevIndex < 0) {
            if (repeat === 'all') {
              prevIndex = currentQueue.length - 1;
            } else {
              await seek(0);
              return;
            }
          }
        }

        const prevTrack = currentQueue[prevIndex];
        if (prevTrack) {
          setCurrentIndex(prevIndex);
          await playTrack(prevTrack, null);
        }
      } else if (playerRef.current && token && playbackMode === 'sdk') {
        await fetch('https://api.spotify.com/v1/me/player/previous', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await seek(0);
      }
    } finally {
      setTimeout(() => {
        previous._isProcessing = false;
      }, 300);
    }
  };

  const seek = async (positionMs) => {
    if (playbackMode === 'preview' && audioFallbackRef.current) {
      audioFallbackRef.current.currentTime = positionMs / 1000;
      setPositionMs(positionMs);
    } else if (playbackMode === 'sdk' && playerRef.current && token) {
      try {
        await fetch(`https://api.spotify.com/v1/me/player/seek?position_ms=${Math.floor(positionMs)}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` }
        });
        setPositionMs(positionMs);
      } catch (e) {
        console.warn('seek failed', e);
      }
    }
  }


  // Toggle shuffle
  const toggleShuffle = async () => {
    console.log('toggleShuffle called, current:', shuffle);
    const newShuffle = !shuffle;
    setShuffle(newShuffle);
    console.log('newShuffle set to:', newShuffle);

    // If SDK mode, update Spotify shuffle state
    if (playerRef.current && token) {
      try {
        console.log('Updating Spotify shuffle state...');
        await fetch(`https://api.spotify.com/v1/me/player/shuffle?state=${newShuffle}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (e) {
        console.warn('toggle shuffle failed', e);
      }
    }

    // Reshuffle queue if enabled
    if (newShuffle && queue.length > 0) {
      const shuffled = shuffleArray(queue);
      const currentTrackInQueue = shuffled.findIndex(t =>
        t.id === currentTrack?.id || t.uri === currentTrack?.uri
      );
      if (currentTrackInQueue !== -1) {
        // Move current track to front
        [shuffled[0], shuffled[currentTrackInQueue]] = [shuffled[currentTrackInQueue], shuffled[0]];
        setCurrentIndex(0);
      }
      setQueue(shuffled);
    }
  };

  // Toggle repeat: off -> all -> one -> off
  const toggleRepeat = async () => {
    console.log('toggleRepeat called, current:', repeat);
    const modes = ['off', 'all', 'one'];
    const currentModeIndex = modes.indexOf(repeat);
    const nextMode = modes[(currentModeIndex + 1) % modes.length];
    setRepeat(nextMode);
    console.log('newRepeat set to:', nextMode);

    // If SDK mode, update Spotify repeat state
    if (playerRef.current && token) {
      try {
        const spotifyState = nextMode === 'off' ? 'off' : nextMode === 'one' ? 'track' : 'context';
        console.log('Updating Spotify repeat state to:', spotifyState);
        await fetch(`https://api.spotify.com/v1/me/player/repeat?state=${spotifyState}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (e) {
        console.warn('toggle repeat failed', e);
      }
    }
  };

  // Toggle like/save track
  const toggleLike = (trackId = null) => {
    const idToToggle = trackId || currentTrack?.id;
    if (!idToToggle) return false;

    setLikedTracks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(idToToggle)) {
        newSet.delete(idToToggle);
      } else {
        newSet.add(idToToggle);
      }
      localStorage.setItem('likedTracks', JSON.stringify([...newSet]));
      return newSet;
    });

    return true;
  };

  // Check if current track is liked
  const isLiked = currentTrack?.id ? likedTracks.has(currentTrack.id) : false;

  // Create playlist
  const createPlaylist = (name) => {
    const newPlaylist = {
      id: Date.now().toString(),
      name,
      tracks: [],
      created: new Date().toISOString(),
      images: []
    };

    const updatedPlaylists = [...playlists, newPlaylist];
    setPlaylists(updatedPlaylists);
    localStorage.setItem('userPlaylists', JSON.stringify(updatedPlaylists));
    return newPlaylist;
  };

  // Add track to playlist
  const addToPlaylist = (playlistId, track) => {
    if (!track || !track.id) return false;

    const updatedPlaylists = playlists.map(playlist => {
      if (playlist.id === playlistId) {
        // Check if track already exists
        if (playlist.tracks.some(t => t.id === track.id)) {
          return playlist;
        }

        // Create proper track object for playlist
        const playlistTrack = {
          id: track.id,
          name: track.title || track.name,
          artists: Array.isArray(track.artists) ? track.artists :
            typeof track.artists === 'string' ? [{ name: track.artists }] :
              [{ name: 'Unknown Artist' }],
          album: {
            name: track.album || 'Unknown Album',
            images: track.image ? [{ url: track.image }] : []
          },
          uri: track.uri,
          preview_url: track.preview_url
        };

        return {
          ...playlist,
          tracks: [...playlist.tracks, playlistTrack]
        };
      }
      return playlist;
    });

    setPlaylists(updatedPlaylists);
    localStorage.setItem('userPlaylists', JSON.stringify(updatedPlaylists));

    // Cache track details
    cacheTrackDetails(track);

    // Trigger storage event for other components
    window.dispatchEvent(new Event('storage'));

    return true;
  };

  // Remove track from playlist
  const removeFromPlaylist = (playlistId, trackId) => {
    const updatedPlaylists = playlists.map(playlist => {
      if (playlist.id === playlistId) {
        return {
          ...playlist,
          tracks: playlist.tracks.filter(t => t.id !== trackId)
        };
      }
      return playlist;
    });

    setPlaylists(updatedPlaylists);
    localStorage.setItem('userPlaylists', JSON.stringify(updatedPlaylists));
  };

  // Delete playlist
  const deletePlaylist = (playlistId) => {
    const updatedPlaylists = playlists.filter(p => p.id !== playlistId);
    setPlaylists(updatedPlaylists);
    localStorage.setItem('userPlaylists', JSON.stringify(updatedPlaylists));
  };

  return (
    <PlayerContext.Provider value={{
      deviceId,
      connected,
      isPlaying,
      currentTrack,
      positionMs,
      durationMs,
      volume,
      setVolume,
      playTrack,
      pause,
      resume,
      next,
      previous,
      playbackMode,
      playbackError,
      seek,
      userPremium,
      shuffle,
      toggleShuffle,
      repeat,
      toggleRepeat,
      isLiked,
      toggleLike,
      likedTracks,
      playlists,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      deletePlaylist,
      queue,
      currentIndex,

    }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  return useContext(PlayerContext);
}
