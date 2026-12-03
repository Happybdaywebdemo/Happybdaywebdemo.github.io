import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Music } from 'lucide-react';
import { motion } from 'framer-motion';
import { birthdayAudio } from '../utils/audio';

interface MusicControlsProps {
  visible: boolean;
}

export const MusicControls: React.FC<MusicControlsProps> = ({ visible }) => {
  const [audioState, setAudioState] = useState(birthdayAudio.getState());

  useEffect(() => {
    return birthdayAudio.subscribe(() => {
      setAudioState(birthdayAudio.getState());
    });
  }, []);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 z-50 flex items-center gap-2"
    >
      <button
        type="button"
        onClick={() => birthdayAudio.toggleMute()}
        aria-label={audioState.isMuted ? 'Unmute birthday music' : 'Mute birthday music'}
        className="flex items-center gap-2 rounded-full border border-[#e09f5a]/45 bg-[#1f110a]/92 px-3.5 py-2 text-xs font-medium text-[#faeee0] shadow-[0_0_20px_rgba(224,159,90,0.22)] transition active:scale-95 hover:border-[#e09f5a]/80"
      >
        {audioState.isPlaying ? (
          <>
            <span className="flex items-end gap-[2px] h-3.5">
              <span className="w-[2.5px] bg-[#ffcb7d] rounded-full animate-[bounce_0.75s_infinite]" style={{ height: '65%' }} />
              <span className="w-[2.5px] bg-[#d88344] rounded-full animate-[bounce_0.55s_infinite_0.15s]" style={{ height: '100%' }} />
              <span className="w-[2.5px] bg-[#ffcb7d] rounded-full animate-[bounce_0.85s_infinite_0.3s]" style={{ height: '50%' }} />
            </span>
            <Volume2 className="w-3.5 h-3.5 text-[#ffcb7d]" />
            <span className="hidden sm:inline">
              {audioState.usingCustomAudio ? 'blue — yung kai' : 'Music Box'}
            </span>
          </>
        ) : (
          <>
            <Music className="w-3.5 h-3.5 text-[#e09f5a]/70" />
            <VolumeX className="w-3.5 h-3.5 text-[#d88344]" />
            <span className="hidden sm:inline">Muted</span>
          </>
        )}
      </button>
    </motion.div>
  );
};
