// src/components/SongCard.jsx
import React from 'react';
import { usePlayer } from '../context/PlayerContext';

export default function SongCard({ track }) {
  const { playTrack } = usePlayer();

  const artists = track.artists ? track.artists.map(a => a.name).join(', ') : track.artists;

  return (
    <div className="p-3 bg-white rounded-lg shadow flex items-center gap-3">
      {track.album?.images?.[2]?.url ? (
        <img src={track.album.images[2].url} alt="art" className="w-12 h-12 object-cover rounded" />
      ) : (
        <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center">♫</div>
      )}

      <div className="flex-1">
        <div className="font-medium">{track.name}</div>
        <div className="text-xs text-gray-500">{artists}</div>
      </div>

      <div>
        <button onClick={() => playTrack(track)} className="px-3 py-1 bg-green-600 text-white rounded">Play</button>
      </div>
    </div>
  );
}
