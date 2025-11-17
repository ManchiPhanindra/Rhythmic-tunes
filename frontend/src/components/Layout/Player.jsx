import { FaStepBackward, FaStepForward, FaVolumeUp, FaRandom, FaRedo, FaRedoAlt, FaHeart } from 'react-icons/fa';
import { BsFillPlayFill, BsPauseFill } from 'react-icons/bs';
import { usePlayer } from '../../context/PlayerContext';

const Player = () => {
  const playerContext = usePlayer();
  
  // Safety check - provide default values if context is not available
  if (!playerContext) {
    return (
      <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center justify-center px-4">
        <p className="text-gray-400 text-sm">Player initializing...</p>
      </div>
    );
  }

  const { 
    isPlaying, 
    currentTrack, 
    positionMs, 
    durationMs, 
    volume, 
    setVolume, 
    pause, 
    resume, 
    next, 
    previous, 
    playbackMode, 
    playbackError, 
    seek,
    shuffle,
    toggleShuffle,
    repeat,
    toggleRepeat,
    isLiked,
    toggleLike
  } = playerContext;

  const formatTime = (ms) => {
    if (!ms) return '0:00';
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progressPercent = durationMs > 0 ? (positionMs / durationMs) * 100 : 0;

  if (!currentTrack) {
    return (
      <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center justify-center px-4">
        <p className="text-gray-400 text-sm">No track selected</p>
      </div>
    );
  }

  // Show error message if playback failed
  if (playbackError && !isPlaying) {
    return (
      <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center justify-between px-4">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          {currentTrack.image && (
            <img 
              src={currentTrack.image} 
              alt={currentTrack.title || 'Track'} 
              className="w-14 h-14 rounded-md object-cover opacity-50 flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{currentTrack.title || 'Unknown Track'}</p>
            <p className="text-xs text-yellow-400 truncate">{playbackError}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <a 
            href={currentTrack.id ? `https://open.spotify.com/track/${currentTrack.id}` : '#'}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 btn-outline rounded-lg text-sm whitespace-nowrap"
          >
            Open in Spotify
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center px-4">
      {/* Track info */}
      <div className="flex items-center w-1/4 min-w-[200px]">
        {currentTrack.image && (
          <img 
            src={currentTrack.image} 
            alt={currentTrack.title || 'Track'} 
            className="w-14 h-14 rounded-md object-cover"
          />
        )}
        <div className="ml-3 flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{currentTrack.title || 'Unknown Track'}</p>
          <p className="text-xs text-gray-400 truncate">{currentTrack.artists || 'Unknown Artist'}</p>
        </div>
        <button 
          onClick={async () => {
            const success = await toggleLike();
            if (!success) {
              console.warn('Failed to toggle like. You may need to re-authenticate with the required permissions.');
            }
          }}
          className={`ml-4 transition-colors ${isLiked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-white'}`}
          title={isLiked ? 'Remove from liked songs' : 'Save to liked songs'}
        >
          <FaHeart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Player controls */}
      <div className="flex-1 flex flex-col items-center px-4">
        <div className="flex items-center space-x-4 mb-2">
          <button 
            onClick={toggleShuffle}
            className={`transition-colors ${shuffle ? 'text-white' : 'text-gray-400 hover:text-white'}`}
            title="Shuffle"
          >
            <FaRandom className="w-4 h-4" />
          </button>
          <button 
            onClick={previous} 
            className="text-gray-400 hover:text-white transition-colors"
            title="Previous"
          >
            <FaStepBackward className="w-4 h-4" />
          </button>
          <button 
            onClick={isPlaying ? pause : resume}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 transition-transform"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <BsPauseFill className="w-5 h-5" />
            ) : (
              <BsFillPlayFill className="w-5 h-5 ml-0.5" />
            )}
          </button>
          <button 
            onClick={next} 
            className="text-gray-400 hover:text-white transition-colors"
            title="Next"
          >
            <FaStepForward className="w-4 h-4" />
          </button>
          <button 
            onClick={toggleRepeat}
            className={`transition-colors ${repeat !== 'off' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
            title={`Repeat: ${repeat === 'off' ? 'Off' : repeat === 'one' ? 'One' : 'All'}`}
          >
            {repeat === 'one' ? (
              <FaRedoAlt className="w-4 h-4" />
            ) : (
              <FaRedo className="w-4 h-4" />
            )}
          </button>
        </div>
        
        <div className="w-full max-w-2xl flex items-center space-x-2 mt-2">
          <span className="text-xs text-gray-400 w-10 text-right">{formatTime(positionMs)}</span>
          <div className="flex-1 flex flex-col items-center">
            <input
              type="range"
              min="0"
              max={durationMs || 0}
              value={positionMs || 0}
              onChange={(e) => {
                const newPosition = parseFloat(e.target.value);
                seek(newPosition);
              }}
              className="w-full h-1 bg-gray-700 rounded-full appearance-none cursor-pointer slider"
              style={{
                background: `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${progressPercent}%, #374151 ${progressPercent}%, #374151 100%)`
              }}
            />
            {playbackMode === 'preview' && (
              <span className="text-xs text-yellow-400 mt-1">Preview (30s)</span>
            )}
          </div>
          <span className="text-xs text-gray-400 w-10">{formatTime(durationMs)}</span>
        </div>
      </div>

      {/* Volume control */}
      <div className="w-1/4 flex justify-end items-center min-w-[150px]">
        <FaVolumeUp className="text-gray-400 mr-2 w-4 h-4" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-24 h-1 bg-gray-700 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, white 0%, white ${volume * 100}%, #374151 ${volume * 100}%, #374151 100%)`
          }}
        />
      </div>
    </div>
  );
};

export default Player;
