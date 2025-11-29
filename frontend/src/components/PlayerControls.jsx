// src/components/PlayerControls.jsx
import React from 'react';
import { FaPlay, FaPause, FaStepForward, FaStepBackward, FaRandom, FaRedo } from 'react-icons/fa';
import { usePlayer } from '../context/PlayerContext';

export default function PlayerControls() {
  const { isPlaying, currentTrack, pause, resume, next, previous, positionMs, durationMs, shuffle, toggleShuffle, repeat, toggleRepeat } = usePlayer();

  const formatMs = (ms) => {
    if (!ms) return '0:00';
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  return (
    <div className="player-controls w-full bg-white/90 rounded-xl shadow p-4 flex items-center gap-4">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleShuffle}
          className={`p-2 rounded hover:bg-gray-100 ${shuffle ? 'text-green-600' : 'text-gray-600'}`}
          title="Shuffle"
        >
          <FaRandom />
        </button>
        <button onClick={previous} className="p-2 rounded hover:bg-gray-100"><FaStepBackward /></button>
        {isPlaying ? (
          <button onClick={pause} className="p-3 rounded-full bg-indigo-600 text-white"><FaPause /></button>
        ) : (
          <button onClick={resume} className="p-3 rounded-full bg-indigo-600 text-white"><FaPlay /></button>
        )}
        <button onClick={next} className="p-2 rounded hover:bg-gray-100"><FaStepForward /></button>
        <button
          onClick={toggleRepeat}
          className={`p-2 rounded hover:bg-gray-100 ${repeat !== 'off' ? 'text-green-600' : 'text-gray-600'}`}
          title={`Repeat: ${repeat}`}
        >
          <FaRedo />
          {repeat === 'one' && <span className="text-[10px] absolute ml-3 -mt-2 font-bold">1</span>}
        </button>
      </div>

      <div className="flex-1">
        <div className="text-sm font-medium">{currentTrack ? currentTrack.title : 'No track'}</div>
        <div className="text-xs text-gray-500">{currentTrack ? currentTrack.artists : ''}</div>
        <div className="mt-2 flex items-center gap-2">
          <div className="text-xs text-gray-500">{formatMs(positionMs)}</div>
          <div className="w-full">
            <input className="player-progress w-full" type="range" min={0} max={durationMs || 0} value={positionMs || 0} readOnly />
          </div>
          <div className="text-xs text-gray-500">{formatMs(durationMs)}</div>
        </div>
      </div>
    </div>
  );
}
