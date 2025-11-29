// src/pages/LocalPlaylists.jsx
import React, { useState } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { FaPlay, FaPause, FaTrash, FaMusic } from 'react-icons/fa';

export default function LocalPlaylists() {
  const { playlists, playTrack, isPlaying, currentTrack, removeFromPlaylist, deletePlaylist } = usePlayer();
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);

  const handlePlayTrack = (track) => {
    if (selectedPlaylist) {
      playTrack(track, selectedPlaylist.tracks);
    }
  };

  const selectedPlaylistData = selectedPlaylist ? playlists.find(p => p.id === selectedPlaylist.id) : null;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-white mb-2">Your Playlists</h1>
        <p className="text-gray-400">Manage your local playlists</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Playlist List */}
        <div className="lg:col-span-1">
          <div className="card">
            <h2 className="text-xl font-semibold text-white mb-4">Playlists</h2>
            {playlists.length === 0 ? (
              <div className="text-center py-8">
                <FaMusic className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">No playlists yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {playlists.map(playlist => (
                  <div
                    key={playlist.id}
                    onClick={() => setSelectedPlaylist(playlist)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors flex justify-between items-center group ${selectedPlaylist?.id === playlist.id
                        ? 'bg-primary text-white'
                        : 'hover:bg-gray-700 text-gray-300'
                      }`}
                  >
                    <div>
                      <div className="font-medium">{playlist.name}</div>
                      <div className="text-sm opacity-75">
                        {playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Delete playlist "${playlist.name}"?`)) {
                          deletePlaylist(playlist.id);
                          if (selectedPlaylist?.id === playlist.id) {
                            setSelectedPlaylist(null);
                          }
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete playlist"
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Playlist Content */}
        <div className="lg:col-span-2">
          {selectedPlaylistData ? (
            <div className="card">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <FaMusic className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedPlaylistData.name}</h2>
                  <p className="text-gray-400">
                    {selectedPlaylistData.tracks.length} {selectedPlaylistData.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              </div>

              {selectedPlaylistData.tracks.length === 0 ? (
                <div className="text-center py-12">
                  <FaMusic className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No songs in this playlist</h3>
                  <p className="text-gray-400">Add songs using the + button in the player</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedPlaylistData.tracks.map((track, index) => {
                    const isCurrentlyPlaying = currentTrack?.id === track.id && isPlaying;

                    return (
                      <div
                        key={track.id || index}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-700/70 transition-colors group"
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
                                <FaMusic className="w-4 h-4 text-gray-400" />
                              </div>
                            )}
                            <button
                              onClick={() => handlePlayTrack(track)}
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
                              {Array.isArray(track.artists)
                                ? track.artists.map(a => a.name).join(', ')
                                : track.artists || 'Unknown Artist'
                              }
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => removeFromPlaylist(selectedPlaylistData.id, track.id)}
                          className="text-gray-400 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                          title="Remove from playlist"
                        >
                          <FaTrash className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <div className="text-center py-12">
                <FaMusic className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Select a playlist</h3>
                <p className="text-gray-400">Choose a playlist from the left to view its songs</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}