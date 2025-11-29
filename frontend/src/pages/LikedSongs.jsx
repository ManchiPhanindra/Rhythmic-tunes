// src/pages/LikedSongs.jsx
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { FaPlay, FaPause, FaHeart, FaPlus, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function LikedSongs() {
  const { auth } = useAuth();
  const { playTrack, isPlaying, currentTrack, toggleLike, likedTracks: likedTrackIds, playlists, addToPlaylist } = usePlayer();
  const token = auth?.access_token;
  const [likedTracks, setLikedTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [selectedTrackToAdd, setSelectedTrackToAdd] = useState(null);

  const loadLikedTracks = async () => {
    setLoading(true);
    setError(null);

    try {
      // Get liked track IDs from localStorage
      const savedLikes = localStorage.getItem('likedTracks');
      if (!savedLikes) {
        setLikedTracks([]);
        setLoading(false);
        return;
      }

      const likedIds = JSON.parse(savedLikes);
      if (likedIds.length === 0) {
        setLikedTracks([]);
        setLoading(false);
        return;
      }

      // Get track details from localStorage cache first
      const cachedTracks = localStorage.getItem('cachedTrackDetails');
      const trackCache = cachedTracks ? JSON.parse(cachedTracks) : {};

      const tracks = [];
      const missingIds = [];

      // Check cache for each liked track
      for (const id of likedIds) {
        if (trackCache[id]) {
          tracks.push(trackCache[id]);
        } else {
          missingIds.push(id);
        }
      }

      // Fetch missing tracks from Spotify API if we have a token
      if (missingIds.length > 0 && token) {
        try {
          // Fetch in batches of 50 (Spotify API limit)
          const batchSize = 50;
          for (let i = 0; i < missingIds.length; i += batchSize) {
            const batch = missingIds.slice(i, i + batchSize);
            const response = await fetch(`https://api.spotify.com/v1/tracks?ids=${batch.join(',')}`, {
              headers: { Authorization: `Bearer ${token}` }
            });

            if (response.ok) {
              const data = await response.json();
              if (data.tracks) {
                for (const track of data.tracks) {
                  if (track) {
                    tracks.push(track);
                    trackCache[track.id] = track;
                  }
                }
              }
            }
          }

          // Update cache
          localStorage.setItem('cachedTrackDetails', JSON.stringify(trackCache));
        } catch (e) {
          console.warn('Failed to fetch some track details:', e);
        }
      }

      // Sort tracks by the order they were liked (most recent first)
      const sortedTracks = tracks.sort((a, b) => {
        const aIndex = likedIds.indexOf(a.id);
        const bIndex = likedIds.indexOf(b.id);
        return aIndex - bIndex;
      });

      setLikedTracks(sortedTracks);
    } catch (e) {
      console.error('Error loading liked tracks:', e);
      setError('Failed to load liked songs: ' + (e.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLikedTracks();
  }, [token, likedTrackIds]);

  const handlePlay = (track) => {
    playTrack(track, likedTracks);
  };

  const openPlaylistModal = (track) => {
    setSelectedTrackToAdd(track);
    setShowPlaylistModal(true);
  };

  const handleAddToPlaylist = (playlistId) => {
    if (selectedTrackToAdd) {
      addToPlaylist(playlistId, selectedTrackToAdd);
      setShowPlaylistModal(false);
      setSelectedTrackToAdd(null);
    }
  };



  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <FaHeart className="w-16 h-16 text-white" />
          </div>
          <div>
            <p className="text-sm text-gray-400 uppercase tracking-wider mb-2">Playlist</p>
            <h1 className="text-5xl font-bold text-white mb-2">Liked Songs</h1>
            <p className="text-gray-400">
              {likedTracks.length} {likedTracks.length === 1 ? 'song' : 'songs'}
            </p>
          </div>
        </div>

        {likedTracks.length > 0 && (
          <button
            onClick={() => handlePlay(likedTracks[0])}
            className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center hover:scale-105 transition-transform shadow-lg"
          >
            <FaPlay className="w-6 h-6 ml-1" />
          </button>
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <p className="text-gray-400">Loading your liked songs...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 mb-6">
          <p className="text-red-400 font-medium mb-2">{error}</p>
          <button
            onClick={() => {
              setError(null);
              loadLikedTracks();
            }}
            className="btn btn-outline"
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {likedTracks.length === 0 ? (
            <div className="text-center py-12">
              <FaHeart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Songs you like will appear here</h3>
              <p className="text-gray-400">Save songs by tapping the heart icon.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {likedTracks.map((track, index) => {
                const isCurrentlyPlaying = currentTrack?.id === track.id && isPlaying;

                return (
                  <div
                    key={track.id || index}
                    className="card flex items-center justify-between hover:bg-gray-700/70 transition-colors group"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-12 h-12 flex-shrink-0 relative">
                        {track.album?.images?.[0]?.url ? (
                          <img
                            src={track.album.images[0].url}
                            alt={track.name}
                            className="w-12 h-12 rounded object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-gray-700 flex items-center justify-center">
                            <FaPlay className="w-4 h-4 text-gray-400" />
                          </div>
                        )}
                        <button
                          onClick={() => handlePlay(track)}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded transition-opacity"
                        >
                          {isCurrentlyPlaying ? (
                            <FaPause className="w-4 h-4 text-white" />
                          ) : (
                            <FaPlay className="w-4 h-4 text-white ml-0.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className={`font-medium truncate ${isCurrentlyPlaying ? 'text-primary' : 'text-white'}`}>
                          {track.name}
                        </div>
                        <div className="text-sm text-gray-400 truncate">
                          {track.artists?.map(a => a.name).join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => openPlaylistModal(track)}
                        className="text-gray-400 hover:text-white transition-colors"
                        title="Add to playlist"
                      >
                        <FaPlus className="w-4 h-4" />
                      </button>
                      <span className="text-xs text-gray-500">
                        {Math.floor((track.duration_ms || 0) / 60000)}:
                        {String(Math.floor(((track.duration_ms || 0) % 60000) / 1000)).padStart(2, '0')}
                      </span>
                      <button
                        onClick={() => {
                          toggleLike(track.id);
                          // Remove from local list immediately
                          setLikedTracks(prev => prev.filter(t => t.id !== track.id));
                        }}
                        className="transition-colors text-red-500 hover:text-red-400"
                        title="Remove from liked songs"
                      >
                        <FaHeart className="w-5 h-5 fill-current" />
                      </button>
                      <a
                        href={track.external_urls?.spotify}
                        target="_blank"
                        rel="noreferrer"
                        className="text-gray-400 hover:text-white transition-colors text-sm"
                      >
                        Open
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {/* Playlist Selection Modal */}
      {showPlaylistModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-lg font-bold text-white">Add to Playlist</h3>
              <button onClick={() => setShowPlaylistModal(false)} className="text-gray-400 hover:text-white">
                <FaTimes />
              </button>
            </div>
            <div className="p-2 overflow-y-auto flex-1">
              {playlists.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 mb-4">No playlists found</p>
                  <a href="/create-playlist" className="text-primary hover:underline">Create a playlist</a>
                </div>
              ) : (
                <div className="space-y-1">
                  {playlists.map(p => (
                    <button
                      key={p.id}
                      onClick={() => handleAddToPlaylist(p.id)}
                      className="w-full text-left p-3 hover:bg-gray-800 rounded-lg flex items-center justify-between group"
                    >
                      <span className="font-medium text-gray-200 group-hover:text-white">{p.name}</span>
                      <span className="text-sm text-gray-500">{p.tracks.length} songs</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

