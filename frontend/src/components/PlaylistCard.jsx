// src/components/PlaylistCard.jsx
import React from 'react';

export default function PlaylistCard({ playlist, onView, onOpen }) {
  return (
    <div className="p-3 bg-white rounded-lg shadow flex items-center justify-between">
      <div>
        <div className="font-medium">{playlist.name}</div>
        <div className="text-xs text-gray-500">{playlist.tracks?.total ?? 0} tracks</div>
      </div>
      <div className="flex gap-2">
        <button onClick={() => onView(playlist)} className="px-3 py-1 border rounded">View</button>
        <a href={playlist.external_urls?.spotify} target="_blank" rel="noreferrer" className="px-3 py-1 rounded border">Open</a>
      </div>
    </div>
  );
}
