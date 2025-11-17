// src/services/spotify.js
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://api.spotify.com/v1';

// Generic fetch wrapper using access token
export async function spotifyFetch(path, accessToken, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    // Handle 401 Unauthorized
    if (res.status === 401) {
      throw new Error('Unauthorized: Invalid or expired access token');
    }

    // Check if response is JSON
    const contentType = res.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await res.text();
      console.error('Non-JSON response:', text);
      throw new Error(`Expected JSON response, got: ${text.substring(0, 100)}...`);
    }

    const data = await res.json();
    
    // Check for API errors in the response
    if (data.error) {
      throw new Error(data.error.message || 'Spotify API error');
    }

    return data;
  } catch (error) {
    console.error('Spotify API request failed:', error);
    throw error;
  }
}

// Search tracks
export function searchTracks(query, accessToken, limit = 20) {
  const params = new URLSearchParams({ q: query, type: 'track', limit: String(limit) });
  return spotifyFetch(`/search?${params.toString()}`, accessToken);
}

// Start playback on a device (give device_id or omit to use active device)
export async function startPlayback(accessToken, uris = [], device_id = null) {
  const url = device_id
    ? `${API_BASE}/me/player/play?device_id=${device_id}`
    : `${API_BASE}/me/player/play`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ uris }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error('Start playback failed: ' + text);
  }
  return res;
}

// Get recommendations based on seed tracks, artists, or genres
export async function getRecommendations(accessToken, options = {}) {
  const {
    seedTracks = [],
    seedArtists = [],
    seedGenres = [],
    limit = 20,
    minEnergy = 0.0,
    maxEnergy = 1.0,
    minPopularity = 0,
    maxPopularity = 100,
  } = options;

  const params = new URLSearchParams();
  
  // Add seeds (up to 5 total seeds across all types)
  if (seedTracks.length > 0) {
    params.append('seed_tracks', seedTracks.slice(0, 5).join(','));
  }
  if (seedArtists.length > 0) {
    const remainingSeeds = 5 - seedTracks.length;
    if (remainingSeeds > 0) {
      params.append('seed_artists', seedArtists.slice(0, remainingSeeds).join(','));
    }
  }
  if (seedGenres.length > 0) {
    const usedSeeds = seedTracks.length + seedArtists.length;
    const remainingSeeds = 5 - usedSeeds;
    if (remainingSeeds > 0) {
      params.append('seed_genres', seedGenres.slice(0, remainingSeeds).join(','));
    }
  }

  params.append('limit', String(limit));
  params.append('min_energy', String(minEnergy));
  params.append('max_energy', String(maxEnergy));
  params.append('min_popularity', String(minPopularity));
  params.append('max_popularity', String(maxPopularity));

  return spotifyFetch(`/recommendations?${params.toString()}`, accessToken);
}