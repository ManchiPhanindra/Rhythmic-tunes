// src/pages/Playlists.jsx
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { spotifyFetch } from '../services/spotify'; // we used spotifyFetch earlier

// Helper: fetch wrapper that uses token and returns json or throws
async function apiGet(path, token) {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || 'API error');
  }
  return res.json();
}

export default function Playlists() {
  const { auth } = useAuth();
  const token = auth?.access_token;
  const [user, setUser] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [selected, setSelected] = useState(null); // playlist object
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    (async () => {
      setError(null);
      try {
        const me = await apiGet('/me', token);
        setUser(me);
        // fetch user's playlists (first 50)
        const pls = await apiGet('/me/playlists?limit=50', token);
        setPlaylists(pls.items || []);
      } catch (e) {
        console.error(e);
        setError('Failed to load playlists: ' + e.message);
      }
    })();
  }, [token]);

  const loadPlaylistTracks = async (playlist) => {
    if (!token || !playlist) return;
    setLoading(true);
    try {
      const data = await apiGet(`/playlists/${playlist.id}/tracks?limit=100`, token);
      // track objects are in data.items[].track
      setTracks(data.items.map(i => i.track).filter(Boolean));
      setSelected(playlist);
    } catch (e) {
      console.error(e);
      setError('Failed to load tracks: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const createPlaylist = async (e) => {
    e && e.preventDefault();
    if (!name || !user || !token) return;
    setCreating(true);
    setError(null);
    try {
      const body = {
        name,
        description: 'Playlist created from RhythmicTunes',
        public: false,
      };
      const res = await fetch(`https://api.spotify.com/v1/users/${user.id}/playlists`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'create playlist error');
      }
      const pl = await res.json();
      setPlaylists(prev => [pl, ...prev]);
      setName('');
    } catch (e) {
      console.error(e);
      setError('Create failed: ' + e.message);
    } finally {
      setCreating(false);
    }
  };

  const addTrackToSelected = async (trackUri) => {
    if (!selected || !token) return;
    try {
      const res = await fetch(`https://api.spotify.com/v1/playlists/${selected.id}/tracks`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ uris: [trackUri] }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'add track error');
      }
      // reload tracks
      await loadPlaylistTracks(selected);
    } catch (e) {
      console.error(e);
      setError('Add track failed: ' + e.message);
    }
  };

  const removeTrackFromSelected = async (trackUri) => {
    if (!selected || !token) return;
    try {
      const body = { tracks: [{ uri: trackUri }] };
      const res = await fetch(`https://api.spotify.com/v1/playlists/${selected.id}/tracks`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'remove track error');
      }
      await loadPlaylistTracks(selected);
    } catch (e) {
      console.error(e);
      setError('Remove track failed: ' + e.message);
    }
  };

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Not Authenticated</h2>
          <p className="text-gray-400 mb-6">Please login to view your playlists.</p>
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
        <h1 className="text-3xl font-bold text-white mb-2">Your Playlists</h1>
        <p className="text-gray-400">Manage and organize your music collections</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-1 card">
          <form onSubmit={createPlaylist} className="mb-4">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New playlist name"
              className="input mb-3"
            />
            <button type="submit" disabled={creating} className="btn btn-primary w-full">
              {creating ? 'Creating…' : 'Create Playlist'}
            </button>
          </form>

          <div className="space-y-2">
            {playlists.map(pl => (
              <div 
                key={pl.id} 
                className="p-3 rounded-lg hover:bg-gray-700/50 flex justify-between items-center cursor-pointer transition-colors"
                onClick={() => loadPlaylistTracks(pl)}
              >
                <div>
                  <div className="font-medium text-white">{pl.name}</div>
                  <div className="text-xs text-gray-400">{pl.tracks?.total || 0} tracks</div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      loadPlaylistTracks(pl);
                    }} 
                    className="px-3 py-1 btn-outline rounded text-sm"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
            {playlists.length === 0 && <div className="text-sm text-gray-400 text-center py-4">No playlists yet.</div>}
          </div>
        </div>

        <div className="md:col-span-2 card">
          <h3 className="font-semibold text-white mb-4">{selected ? selected.name : 'Select a playlist'}</h3>
          {loading && <div className="text-gray-400">Loading tracks…</div>}
          {selected ? (
            <>
              <div className="space-y-2 mb-4 max-h-96 overflow-y-auto">
                {tracks.map(tr => (
                  <div key={tr.id} className="p-3 rounded-lg hover:bg-gray-700/50 flex justify-between items-center">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white truncate">{tr.name}</div>
                      <div className="text-xs text-gray-400 truncate">{tr.artists?.map(a=>a.name).join(', ')}</div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => window.open(tr.external_urls.spotify, '_blank')} 
                        className="px-3 py-1 btn-outline rounded text-sm"
                      >
                        Open
                      </button>
                      <button 
                        onClick={() => removeTrackFromSelected(tr.uri)} 
                        className="px-3 py-1 bg-red-900/50 text-red-200 rounded text-sm hover:bg-red-800/50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                {tracks.length === 0 && <div className="text-sm text-gray-400 text-center py-4">This playlist has no tracks.</div>}
              </div>

              <div className="border-t border-gray-700 pt-4">
                <h4 className="font-semibold text-white mb-3">Add track to this playlist</h4>
                <AddTrackForm onAdd={(uri) => addTrackToSelected(uri)} />
              </div>
            </>
          ) : (
            <div className="text-gray-400 text-center py-8">Select a playlist from the left to view and edit its tracks.</div>
          )}
        </div>
      </div>
    </div>
  );
}

// Small form to add track URI
function AddTrackForm({ onAdd }) {
  const [uri, setUri] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const submit = async (e) => {
    e && e.preventDefault();
    if (!uri) return;
    setErr(null);
    setLoading(true);
    try {
      await onAdd(uri);
      setUri('');
    } catch (error) {
      setErr('Add failed: ' + (error.message || 'unknown'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <form onSubmit={submit} className="flex gap-2 items-center">
        <input 
          value={uri} 
          onChange={(e) => setUri(e.target.value)} 
          placeholder="spotify:track:<id> or https://open.spotify.com/track/..." 
          className="input flex-1" 
        />
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? 'Adding…' : 'Add'}
        </button>
      </form>
      {err && <div className="text-red-400 text-sm mt-2">{err}</div>}
    </div>
  );
}
