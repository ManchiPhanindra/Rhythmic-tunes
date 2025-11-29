// src/pages/Search.jsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSearch } from '../context/SearchContext';
import { searchTracks, getRecommendations } from '../services/spotify';
import { searchLocalTracks } from '../services/localApi';

// Simple song card inline — replace with SongCard component if you make one
function SongRow({ t, onPlay }) {
  const artists = t.artists?.map(a => a.name).join(', ');
  return (
    <div className="card flex items-center justify-between hover:bg-gray-700/70 transition-colors">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        {t.album?.images?.[0]?.url && (
          <img
            src={t.album.images[0].url}
            alt={t.name}
            className="w-12 h-12 rounded object-cover"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="font-medium text-white truncate">{t.name}</div>
          <div className="text-sm text-gray-400 truncate">{artists}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => onPlay(t)} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-accent transition-colors">
          Play
        </button>
        <a href={t.external_urls.spotify} target="_blank" rel="noreferrer" className="px-4 py-2 btn-outline rounded-lg">
          Open
        </a>
      </div>
    </div>
  );
}

export default function Search() {
  const { auth } = useAuth();
  const { playTrack } = usePlayer();
  const {
    query: q, setQuery: setQ,
    results, setResults,
    recommendations, setRecommendations
  } = useSearch();
  const token = auth?.access_token;
  const [loading, setLoading] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [err, setErr] = useState(null);

  const onSearch = async (e) => {
    if (e) e.preventDefault();
    if (!q) {
      setErr('Please enter a search term');
      return;
    }
    if (!token) {
      setErr('Not authenticated. Please sign in first.');
      return;
    }

    setErr(null);
    setLoading(true);
    setResults([]);
    setRecommendations([]);

    try {
      console.log('Searching for:', q);
      const [spotifyRes, localSongs] = await Promise.all([
        searchTracks(q, token, 30),
        searchLocalTracks(q)
      ]);
      console.log('Search results:', spotifyRes, localSongs);

      if (!spotifyRes || !spotifyRes.tracks) {
        throw new Error('Invalid response from Spotify API');
      }

      const spotifyTracks = spotifyRes.tracks.items || [];
      const allTracks = [...localSongs, ...spotifyTracks];

      setResults(allTracks);

      // Fetch recommendations based on top search results (only Spotify tracks)
      if (spotifyTracks.length > 0) {
        fetchRecommendations(spotifyTracks);
      }
    } catch (error) {
      console.error('Search error:', error);
      let errorMessage = 'Search failed: ' + (error.message || 'Unknown error');

      // Handle specific error cases
      if (error.message.includes('401')) {
        errorMessage = 'Session expired. Please sign in again.';
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'Too many requests. Please try again later.';
      }

      setErr(errorMessage);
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
          seedTracks: seedTracks.slice(0, 3),
          seedArtists: seedArtists.slice(0, 2),
          limit: 20,
        });

        // Filter out tracks that are already in search results
        const resultIds = new Set(tracks.map(t => t.id));
        const filteredRecs = (recData.tracks || []).filter(t => !resultIds.has(t.id));
        setRecommendations(filteredRecs);
      }
    } catch (err) {
      console.warn('Failed to fetch recommendations:', err);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Not Authenticated</h2>
          <p className="text-gray-400 mb-6">Please login to search for tracks.</p>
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
        <h1 className="text-3xl font-bold text-white mb-2">Search</h1>
        <p className="text-gray-400">Find your favorite tracks, artists, and albums</p>
      </div>

      <form onSubmit={onSearch} className="mb-6">
        <div className="flex gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tracks, artists, albums..."
            className="input flex-1"
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      {err && (
        <div className="mb-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
          {err}
        </div>
      )}

      {loading && (
        <div className="text-center py-8">
          <p className="text-gray-400">Searching…</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Results</h2>
          <div className="space-y-2">
            {results.map(t => (
              <SongRow key={t.id} t={t} onPlay={(track) => playTrack(track, results)} />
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
            {recommendations.map(t => (
              <SongRow key={t.id} t={t} onPlay={(track) => playTrack(track, recommendations)} />
            ))}
          </div>
        </div>
      )}

      {results.length === 0 && !loading && q && (
        <div className="text-center py-12">
          <p className="text-gray-400">No results found. Try searching for "lofi" or "adele".</p>
        </div>
      )}

      {results.length === 0 && !loading && !q && (
        <div className="text-center py-12">
          <p className="text-gray-400">Enter a search term to find music.</p>
        </div>
      )}
    </div>
  );
}
