// src/pages/Library.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaHeart, FaMusic, FaClock, FaPlus, FaSearch, FaPlay } from 'react-icons/fa';
import { BsCollectionPlay } from 'react-icons/bs';

export default function Library() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const token = auth?.access_token;
  const [likedCount, setLikedCount] = useState(0);
  const [playlists, setPlaylists] = useState([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const loadLibrary = async () => {
      setLoading(true);
      try {
        // Load liked songs count from localStorage
        const savedLikes = localStorage.getItem('likedTracks');
        const likedIds = savedLikes ? JSON.parse(savedLikes) : [];
        setLikedCount(likedIds.length);

        // Load playlists from localStorage
        const savedPlaylists = localStorage.getItem('userPlaylists');
        const localPlaylists = savedPlaylists ? JSON.parse(savedPlaylists) : [];
        setPlaylists(localPlaylists);

        // Load recently played (only if token available)
        if (token) {
          try {
            const recentResponse = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=20', {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (recentResponse.ok) {
              const recentData = await recentResponse.json();
              setRecentlyPlayed(recentData.items?.map(item => item.track) || []);
            }
          } catch (e) {
            console.warn('Failed to load recently played:', e);
          }
        }
      } catch (e) {
        console.error('Failed to load library:', e);
      } finally {
        setLoading(false);
      }
    };
    
    loadLibrary();
  }, [token]);

  // Listen for playlist changes
  useEffect(() => {
    const handleStorageChange = () => {
      const savedPlaylists = localStorage.getItem('userPlaylists');
      const localPlaylists = savedPlaylists ? JSON.parse(savedPlaylists) : [];
      setPlaylists(localPlaylists);
      
      const savedLikes = localStorage.getItem('likedTracks');
      const likedIds = savedLikes ? JSON.parse(savedLikes) : [];
      setLikedCount(likedIds.length);
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const filteredPlaylists = playlists.filter(playlist =>
    playlist.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Not Authenticated</h2>
          <p className="text-gray-400 mb-6">Please login to view your library.</p>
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
        <h1 className="text-4xl font-bold text-white mb-2">Your Library</h1>
        <p className="text-gray-400">All your music in one place</p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search in your library..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-400">Loading your library...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Quick Access */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">Quick Access</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Liked Songs */}
              <div
                onClick={() => navigate('/liked')}
                className="card cursor-pointer hover:bg-gray-700/70 transition-all group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500 opacity-90 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
                    <FaHeart className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white text-lg">Liked Songs</h3>
                    <p className="text-white/80 text-sm">{likedCount} songs</p>
                  </div>
                  <FaPlay className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              {/* Create Playlist */}
              <div
                onClick={() => navigate('/create-playlist')}
                className="card cursor-pointer hover:bg-gray-700/70 transition-all group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-cyan-500 opacity-90 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
                    <FaPlus className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white text-lg">Create Playlist</h3>
                    <p className="text-white/80 text-sm">Make a new playlist</p>
                  </div>
                  <FaPlus className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>
          </div>

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <FaClock className="w-6 h-6" />
                  Recently Played
                </h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {recentlyPlayed.slice(0, 12).map((track) => (
                  <div
                    key={track.id}
                    className="card cursor-pointer hover:bg-gray-700/70 transition-all group"
                    onClick={() => navigate('/search')}
                  >
                    {track.album?.images?.[0]?.url ? (
                      <div className="relative mb-3">
                        <img
                          src={track.album.images[0].url}
                          alt={track.name}
                          className="w-full aspect-square rounded object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded transition-opacity">
                          <FaPlay className="w-8 h-8 text-white ml-1" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full aspect-square rounded bg-gray-700 flex items-center justify-center mb-3">
                        <FaMusic className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                    <h4 className="font-medium text-white truncate text-sm">{track.name}</h4>
                    <p className="text-xs text-gray-400 truncate">
                      {track.artists?.map(a => a.name).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Your Playlists */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <BsCollectionPlay className="w-6 h-6" />
                Your Playlists
              </h2>
              <button
                onClick={() => navigate('/create-playlist')}
                className="text-primary hover:text-accent transition-colors text-sm font-medium"
              >
                Create Playlist
              </button>
            </div>
            
            {filteredPlaylists.length === 0 ? (
              <div className="text-center py-12 bg-gray-800 rounded-xl">
                {searchQuery ? (
                  <>
                    <p className="text-gray-400 mb-4">No playlists found matching "{searchQuery}"</p>
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-primary hover:text-accent"
                    >
                      Clear search
                    </button>
                  </>
                ) : (
                  <>
                    <BsCollectionPlay className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">Create your first playlist</h3>
                    <p className="text-gray-400 mb-6">It's easy, we'll help you</p>
                    <button
                      onClick={() => navigate('/create-playlist')}
                      className="btn btn-primary"
                    >
                      Create Playlist
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredPlaylists.map((playlist) => (
                  <div
                    key={playlist.id}
                    onClick={() => navigate(`/local-playlists`)}
                    className="card cursor-pointer hover:bg-gray-700/70 transition-all group"
                  >
                    {playlist.images?.[0]?.url ? (
                      <div className="relative mb-3">
                        <img
                          src={playlist.images[0].url}
                          alt={playlist.name}
                          className="w-full aspect-square rounded object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded transition-opacity">
                          <FaPlay className="w-8 h-8 text-white ml-1" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full aspect-square rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3">
                        <BsCollectionPlay className="w-12 h-12 text-white" />
                      </div>
                    )}
                    <h4 className="font-medium text-white truncate text-sm mb-1">{playlist.name}</h4>
                    <p className="text-xs text-gray-400">
                      {playlist.tracks?.length || 0} {playlist.tracks?.length === 1 ? 'song' : 'songs'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

