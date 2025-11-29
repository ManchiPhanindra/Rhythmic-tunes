// src/pages/CreatePlaylist.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { FaArrowLeft, FaMusic } from 'react-icons/fa';

export default function CreatePlaylist() {
  const navigate = useNavigate();
  const { createPlaylist } = usePlayer();
  const [playlistName, setPlaylistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    
    setIsCreating(true);
    try {
      createPlaylist(playlistName.trim());
      navigate('/library');
    } catch (error) {
      console.error('Failed to create playlist:', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <button
          onClick={() => navigate('/library')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
        >
          <FaArrowLeft className="w-4 h-4" />
          Back to Library
        </button>
        <h1 className="text-4xl font-bold text-white mb-2">Create Playlist</h1>
        <p className="text-gray-400">Give your playlist a name</p>
      </div>

      <div className="max-w-md">
        <div className="card">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <FaMusic className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">New Playlist</h3>
              <p className="text-sm text-gray-400">0 songs</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label htmlFor="playlistName" className="block text-sm font-medium text-white mb-2">
                Playlist Name
              </label>
              <input
                type="text"
                id="playlistName"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                placeholder="My Playlist #1"
                className="input w-full"
                maxLength={100}
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/library')}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!playlistName.trim() || isCreating}
                className="btn btn-primary flex-1"
              >
                {isCreating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}