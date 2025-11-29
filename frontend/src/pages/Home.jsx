// src/pages/Home.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSearch } from '../context/SearchContext';
import { searchTracks } from '../services/spotify';
import { searchLocalTracks } from '../services/localApi';
import { FaPlus, FaTimes, FaHeart, FaPlay } from 'react-icons/fa';
import { BsCollectionPlay } from 'react-icons/bs';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const { playTrack, playlists, addToPlaylist } = usePlayer();
  const {
    query, setQuery,
    results, setResults,
    lastSearchTerm, setLastSearchTerm
  } = useSearch();
  const token = auth?.access_token;
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [selectedTrackToAdd, setSelectedTrackToAdd] = useState(null);
  const [likedSongs, setLikedSongs] = useState([]);
  const [playlistSongs, setPlaylistSongs] = useState([]);

  useEffect(() => {
    // Load liked songs details
    const savedLikes = localStorage.getItem('likedTracks');
    const likedIds = savedLikes ? JSON.parse(savedLikes) : [];

    if (likedIds.length > 0) {
      const cachedTracks = localStorage.getItem('cachedTrackDetails');
      const trackCache = cachedTracks ? JSON.parse(cachedTracks) : {};

      const songs = likedIds
        .map(id => trackCache[id])
        .filter(Boolean); // Only keep tracks we have details for

      setLikedSongs(songs.reverse()); // Show most recent first
    }

    // Load playlist songs
    const savedPlaylists = localStorage.getItem('userPlaylists');
    const playlists = savedPlaylists ? JSON.parse(savedPlaylists) : [];
    const allPlaylistTracks = playlists.flatMap(p => p.tracks || []);
    // Remove duplicates based on ID
    const uniquePlaylistTracks = Array.from(new Map(allPlaylistTracks.map(t => [t.id, t])).values());
    setPlaylistSongs(uniquePlaylistTracks.reverse());
  }, []);

  const onSearch = async (e) => {
    e.preventDefault();
    if (!query) return;
    setLastSearchTerm(query);
    setError(null);
    setLoading(true);
    setLoading(true);
    try {
      const [spotifyData, localSongs] = await Promise.all([
        searchTracks(query, token, 20),
        searchLocalTracks(query)
      ]);

      const spotifyTracks = spotifyData.tracks.items || [];
      const allTracks = [...localSongs, ...spotifyTracks];

      setResults(allTracks);

      // Fetch recommendations based on top search results (only Spotify tracks)
      // if (spotifyTracks.length > 0) {
      //   fetchRecommendations(spotifyTracks);
      // }
    } catch (err) {
      console.error(err);
      setError('Search failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Welcome to Rhythmic Tunes</h2>
          <p className="text-gray-400 mb-6">Please login to start searching and playing music.</p>
          <a href="/login" className="btn btn-primary inline-block">
            Sign in with Spotify
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-8 animate-slide-up">
        <h1 className="text-4xl md:text-6xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          Home
        </h1>
        <p className="text-gray-400 text-lg">Discover and play your favorite music</p>
      </div>

      <form onSubmit={onSearch} className="mb-6">
        <div className="flex gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tracks, artists, albums..."
            className="input flex-1"
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
          {error}
        </div>
      )}

      {/* Liked Songs List */}
      {!query && !results.length && likedSongs.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Your Liked Songs</h2>
          <div className="space-y-2">
            {likedSongs.map((t) => (
              <div
                key={t.id}
                className="card flex items-center justify-between hover:bg-gray-700/70 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  {t.album?.images?.[0]?.url && (
                    <img
                      src={t.album.images[0].url}
                      alt={t.name}
                      className="w-12 h-12 rounded object-cover"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-white truncate">{t.name}</div>
                    </div>
                    <div className="text-sm text-gray-400 truncate">
                      {t.artists.map(a => a.name).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => playTrack(t, likedSongs)}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-accent transition-colors"
                  >
                    Play
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Playlist Songs List */}
      {!query && !results.length && playlistSongs.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Songs from your Playlists</h2>
          <div className="space-y-2">
            {playlistSongs.map((t) => (
              <div
                key={`pl-${t.id}`}
                className="card flex items-center justify-between hover:bg-gray-700/70 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  {t.album?.images?.[0]?.url ? (
                    <img
                      src={t.album.images[0].url}
                      alt={t.name}
                      className="w-12 h-12 rounded object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-gray-700 flex items-center justify-center">
                      <FaMusic className="w-4 h-4 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-white truncate">{t.name}</div>
                    </div>
                    <div className="text-sm text-gray-400 truncate">
                      {Array.isArray(t.artists)
                        ? t.artists.map(a => a.name).join(', ')
                        : t.artists || 'Unknown Artist'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => playTrack(t, playlistSongs)}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-accent transition-colors"
                  >
                    Play
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {
        results.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white mb-4">Search Results</h2>
            <div className="space-y-2">
              {results.map((t) => (
                <div
                  key={t.id}
                  className="card flex items-center justify-between hover:bg-gray-700/70 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {t.album?.images?.[0]?.url && (
                      <img
                        src={t.album.images[0].url}
                        alt={t.name}
                        className="w-12 h-12 rounded object-cover"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="font-medium text-white truncate">{t.name}</div>
                        {t.preview_url && (
                          <span className="text-xs text-green-400 bg-green-400/20 px-2 py-0.5 rounded" title="Preview available">
                            Preview
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-400 truncate">
                        {t.artists.map(a => a.name).join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openPlaylistModal(t)}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                      title="Add to playlist"
                    >
                      <FaPlus />
                    </button>
                    <button
                      onClick={() => playTrack(t, results)}
                      className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-accent transition-colors"
                      title={t.preview_url ? 'Play preview' : 'Play (may require Premium)'}
                    >
                      Play
                    </button>
                    <a
                      href={t.external_urls.spotify}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 btn-outline rounded-lg"
                    >
                      Open
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      }

      {
        results.length === 0 && !loading && query && (
          <div className="text-center py-12">
            <p className="text-gray-400">No results found. Try a different search term.</p>
          </div>
        )
      }

      {/* Playlist Selection Modal */}
      {
        showPlaylistModal && (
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
        )
      }
    </div >
  );
}
