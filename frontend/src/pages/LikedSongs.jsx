// src/pages/LikedSongs.jsx
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { FaPlay, FaPause, FaHeart } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function LikedSongs() {
  const { auth, logout, login } = useAuth();
  const { playTrack, isPlaying, currentTrack, toggleLike, isLiked, refreshLikedTracks } = usePlayer();
  const token = auth?.access_token;
  const navigate = useNavigate();
  const [likedTracks, setLikedTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsReAuth, setNeedsReAuth] = useState(false);

  const loadLikedTracks = async () => {
    if (!token) {
      setError('Please login to view your liked songs.');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      let allTracks = [];
      let nextUrl = 'https://api.spotify.com/v1/me/tracks?limit=50';
      
      // Fetch all liked tracks (handle pagination)
      while (nextUrl) {
        const response = await fetch(nextUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          if (response.status === 401) {
            setNeedsReAuth(true);
            throw new Error('Session expired. Please login again.');
          } else if (response.status === 403) {
            setNeedsReAuth(true);
            throw new Error('Missing permissions. Please re-authenticate to grant access to your liked songs.');
          } else {
            throw new Error(errorData.error?.message || `Failed to load liked tracks (${response.status})`);
          }
        }
        
        const data = await response.json();
        if (data.items && Array.isArray(data.items)) {
          allTracks = [...allTracks, ...data.items.map(item => item.track).filter(Boolean)];
        }
        nextUrl = data.next;
      }
      
      setLikedTracks(allTracks);
    } catch (e) {
      console.error('Error loading liked tracks:', e);
      setError('Failed to load liked songs: ' + (e.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLikedTracks();
  }, [token]);

  const handlePlay = (track) => {
    playTrack(track, likedTracks);
  };

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Not Authenticated</h2>
          <p className="text-gray-400 mb-6">Please login to view your liked songs.</p>
          <a href="/login" className="btn btn-primary inline-block">
            Sign in with Spotify
          </a>
        </div>
      </div>
    );
  }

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
          <div className="mb-4">
            <p className="text-red-400 font-medium mb-2">{error}</p>
            {needsReAuth && (
              <p className="text-gray-400 text-sm">
                Your current session doesn't have permission to access liked songs. 
                Click the button below to re-authenticate and grant the required permissions.
              </p>
            )}
          </div>
          {needsReAuth && (
            <div className="flex gap-3">
              <button
                onClick={() => {
                  logout();
                  // Small delay to ensure logout completes
                  setTimeout(() => {
                    login();
                  }, 100);
                }}
                className="btn btn-primary"
              >
                Re-authenticate with Spotify
              </button>
              <button
                onClick={() => {
                  setError(null);
                  setNeedsReAuth(false);
                  loadLikedTracks();
                }}
                className="btn btn-outline"
              >
                Try Again
              </button>
            </div>
          )}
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
                      <span className="text-xs text-gray-500">
                        {Math.floor((track.duration_ms || 0) / 60000)}:
                        {String(Math.floor(((track.duration_ms || 0) % 60000) / 1000)).padStart(2, '0')}
                      </span>
                      <button
                        onClick={async () => {
                          const success = await toggleLike(track.id);
                          if (success) {
                            // Reload the list to ensure sync with Spotify
                            await loadLikedTracks();
                            // Also refresh the context
                            if (refreshLikedTracks) {
                              await refreshLikedTracks();
                            }
                          } else {
                            // Show error message
                            setError('Failed to update liked songs. Please make sure you have the required permissions and try again.');
                            setTimeout(() => setError(null), 5000);
                          }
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
    </div>
  );
}

