// src/pages/Home.jsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { searchTracks, getRecommendations } from '../services/spotify';

export default function Home() {
  const { auth } = useAuth();
  const { playTrack } = usePlayer();
  const token = auth?.access_token;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const onSearch = async (e) => {
    e.preventDefault();
    if (!query) return;
    setError(null);
    setLoading(true);
    setRecommendations([]);
    try {
      const data = await searchTracks(query, token, 20);
      const tracks = data.tracks.items || [];
      setResults(tracks);
      
      // Fetch recommendations based on top search results
      if (tracks.length > 0) {
        fetchRecommendations(tracks);
      }
    } catch (err) {
      console.error(err);
      setError('Search failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async (tracks) => {
    if (!token || tracks.length === 0) return;
    
    setLoadingRecommendations(true);
    try {
      // Use top 3-5 tracks as seed tracks for recommendations
      const seedTracks = tracks.slice(0, 5).map(t => t.id).filter(Boolean);
      
      // Also get seed artists from top tracks
      const seedArtists = [];
      tracks.slice(0, 3).forEach(track => {
        if (track.artists && track.artists.length > 0) {
          const artistId = track.artists[0].id;
          if (artistId && !seedArtists.includes(artistId)) {
            seedArtists.push(artistId);
          }
        }
      });

      if (seedTracks.length > 0 || seedArtists.length > 0) {
        const recData = await getRecommendations(token, {
          seedTracks: seedTracks.slice(0, 3), // Max 5 seeds total, use 3 tracks
          seedArtists: seedArtists.slice(0, 2), // Use 2 artists
          limit: 20,
        });
        
        // Filter out tracks that are already in search results
        const resultIds = new Set(tracks.map(t => t.id));
        const filteredRecs = (recData.tracks || []).filter(t => !resultIds.has(t.id));
        setRecommendations(filteredRecs);
      }
    } catch (err) {
      console.warn('Failed to fetch recommendations:', err);
      // Don't show error for recommendations, just log it
    } finally {
      setLoadingRecommendations(false);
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
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Home</h1>
        <p className="text-gray-400">Discover and play your favorite music</p>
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

      {results.length > 0 && (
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
      )}

      {loadingRecommendations && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Recommended for You</h2>
          <div className="text-center py-8">
            <p className="text-gray-400">Loading recommendations...</p>
          </div>
        </div>
      )}

      {recommendations.length > 0 && !loadingRecommendations && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">
            Recommended for You
            <span className="text-sm text-gray-400 font-normal ml-2">
              (Based on your search)
            </span>
          </h2>
          <div className="space-y-2">
            {recommendations.map((t) => (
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
                    onClick={() => playTrack(t, recommendations)} 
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
      )}

      {results.length === 0 && !loading && query && (
        <div className="text-center py-12">
          <p className="text-gray-400">No results found. Try a different search term.</p>
        </div>
      )}
    </div>
  );
}
