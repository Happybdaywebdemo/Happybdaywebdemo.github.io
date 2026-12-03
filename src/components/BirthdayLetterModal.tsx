import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { RotateCcw, Cake, Heart, Sparkles } from 'lucide-react';

interface BirthdayLetterModalProps {
  visible: boolean;
  onBackToCake: () => void;
}

interface LetterLine {
  text: string;
  cooldownMs: number;
  variant?: 'greeting' | 'body' | 'highlight' | 'signature';
}

const EXTENDED_LETTER_LINES: LetterLine[] = [
  {
    text: 'Dear Kaashvi,',
    cooldownMs: 1200,
    variant: 'greeting',
  },
  {
    text: 'Happy 18th Birthday. Today marks the beginning of an entirely new chapter in your life.',
    cooldownMs: 1700,
    variant: 'body',
  },
  {
    text: 'Eighteen is such a special milestone — full of freedom, bigger dreams, late-night laughs, and figuring out who you want to become.',
    cooldownMs: 1950,
    variant: 'body',
  },
  {
    text: 'Before the day gets busy with wishes and celebrations, I just wanted to take a quiet, honest moment to write this for you.',
    cooldownMs: 1900,
    variant: 'body',
  },
  {
    text: 'I was honestly really happy during the time you were with me.',
    cooldownMs: 1800,
    variant: 'highlight',
  },
  {
    text: 'The conversations, the little moments, and simply having you around meant a lot more than I probably ever put into words.',
    cooldownMs: 1950,
    variant: 'body',
  },
  {
    text: "Even though things didn't work out the way I had expected, I don't hold onto any bitterness or regret.",
    cooldownMs: 1950,
    variant: 'highlight',
  },
  {
    text: 'Sometimes two paths just take different turns, and all you can genuinely wish for the other person is peace and good days ahead.',
    cooldownMs: 2000,
    variant: 'body',
  },
  {
    text: 'As you step into 18, I truly hope you meet someone who genuinely cares for you.',
    cooldownMs: 1900,
    variant: 'highlight',
  },
  {
    text: 'Someone who listens closely when you talk, respects your feelings, stands by you when days feel heavy,',
    cooldownMs: 1950,
    variant: 'body',
  },
  {
    text: 'and treats your heart with the kindness and patience you truly deserve.',
    cooldownMs: 1850,
    variant: 'highlight',
  },
  {
    text: 'I hope you never shrink yourself for anyone, and that you always surround yourself with people who make you feel valued.',
    cooldownMs: 1950,
    variant: 'body',
  },
  {
    text: 'Chase every goal you set your mind to this year, laugh loudly, protect your peace, and keep that warm energy of yours alive.',
    cooldownMs: 1950,
    variant: 'body',
  },
  {
    text: 'No matter where life takes you from here, I will always quietly root for your happiness and your success.',
    cooldownMs: 1900,
    variant: 'body',
  },
  {
    text: 'Keep shining, stay kind, and have the happiest, brightest 18th birthday, Kaashvi.',
    cooldownMs: 1750,
    variant: 'highlight',
  },
  {
    text: '— Wishing you the very best, always.',
    cooldownMs: 900,
    variant: 'signature',
  },
];

export const BirthdayLetterModal: React.FC<BirthdayLetterModalProps> = ({
  visible,
  onBackToCake,
}) => {
  const [visibleCount, setVisibleCount] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isDone = visibleCount >= EXTENDED_LETTER_LINES.length;
  const activeCooldownMs =
    visibleCount > 0 && visibleCount < EXTENDED_LETTER_LINES.length
      ? EXTENDED_LETTER_LINES[visibleCount - 1].cooldownMs
      : 0;

  // Start from line 1 whenever modal opens or replays
  useEffect(() => {
    if (!visible) {
      setVisibleCount(0);
      return;
    }
    setVisibleCount(1);
  }, [visible, replayKey]);

  // StrictMode-safe sequential cooldown reveal
  useEffect(() => {
    if (!visible || visibleCount <= 0 || visibleCount >= EXTENDED_LETTER_LINES.length) {
      return;
    }

    const delay = EXTENDED_LETTER_LINES[visibleCount - 1].cooldownMs;
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => {
        const next = Math.min(EXTENDED_LETTER_LINES.length, prev + 1);
        if (next === EXTENDED_LETTER_LINES.length) {
          confetti({
            particleCount: 75,
            spread: 95,
            origin: { y: 0.7 },
            colors: ['#ffcf87', '#e09f5a', '#b86f38', '#fff4e0'],
          });
        }
        return next;
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [visible, visibleCount, replayKey]);

  useEffect(() => {
    if (visible && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [visibleCount, visible]);

  if (!visible) return null;

  const handleReplay = () => {
    setVisibleCount(1);
    setReplayKey((k) => k + 1);
  };

  const handleShowAll = () => {
    setVisibleCount(EXTENDED_LETTER_LINES.length);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#090402]/84 px-4 pb-6 pt-16"
    >
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#e09f5a]/55 bg-gradient-to-b from-[#28140a]/95 via-[#1c0d06]/95 to-[#120703]/95 p-5 sm:p-7 shadow-[0_30px_80px_rgba(0,0,0,0.88)]"
      >
        <div className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[#e09f5a]/20" />

        {/* Header */}
        <div className="relative z-10 mb-3 flex items-center justify-between border-b border-[#e09f5a]/25 pb-2.5">
          <span className="font-script text-2xl sm:text-3xl text-gold-shimmer">
            18th Birthday Note
          </span>
          {!isDone && (
            <button
              type="button"
              onClick={handleShowAll}
              className="rounded-full border border-[#e09f5a]/30 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-[#e5cbb3] transition hover:border-[#ffcf87]/65 hover:text-[#fff2e2]"
            >
              Show all
            </button>
          )}
        </div>

        {/* Scrollable Content: Pretty Love-Sign Framed Photo + Letter */}
        <div className="letter-scroll relative z-10 max-h-[60dvh] overflow-y-auto pr-2">
          {/* Pretty Love-Sign Framed Portrait at Top of Letter */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="mb-5 mt-1 flex flex-col items-center"
          >
            <div className="relative flex items-center justify-center">
              {/* Soft warm halo behind photo frame */}
              <div className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-[#e09f5a]/30 via-[#d8766a]/20 to-[#ffcf87]/30 blur-xl" />

              {/* Decorative Corner Sparkles & Mini Hearts */}
              <motion.span
                animate={{ y: [-3, 3, -3], rotate: [-8, 8, -8] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute -top-2 -left-3 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-[#ffcf87]/55 bg-[#2d150a] shadow-md"
              >
                <Heart className="h-3.5 w-3.5 fill-[#e58c7c] text-[#ffcf87]" />
              </motion.span>

              <motion.span
                animate={{ y: [3, -3, 3], rotate: [8, -8, 8] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute -top-2 -right-3 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-[#ffcf87]/55 bg-[#2d150a] shadow-md"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#ffcf87]" />
              </motion.span>

              {/* Outer Ornate Bronze-Gold Love Frame */}
              <div className="relative rounded-full bg-gradient-to-br from-[#ffdfaa] via-[#c77e3e] to-[#6e3814] p-[3.5px] shadow-[0_12px_32px_rgba(224,159,90,0.35)]">
                <div className="rounded-full bg-[#241007] p-[3px]">
                  <div className="relative h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-full border border-[#ffcf87]/40">
                    <img
                      src={`${import.meta.env.BASE_URL}images/kaashvi.webp`}
                      alt="Kaashvi"
                      className="h-full w-full object-cover object-[50%_30%]"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Crest Heart Badge */}
              <div className="absolute -bottom-2.5 z-20 flex items-center gap-1 rounded-full border border-[#ffcf87]/70 bg-gradient-to-r from-[#5a2810] via-[#8d491e] to-[#5a2810] px-2.5 py-0.5 shadow-lg">
                <Heart className="h-3 w-3 fill-[#ff9e8a] text-[#ffcf87]" />
                <span className="font-display text-[11px] font-semibold tracking-wider text-[#fff2de]">
                  18
                </span>
                <Heart className="h-3 w-3 fill-[#ff9e8a] text-[#ffcf87]" />
              </div>
            </div>
          </motion.div>

          {/* Animated Line-by-Line Reveal */}
          <div className="space-y-3.5">
            {EXTENDED_LETTER_LINES.slice(0, visibleCount).map((line, index) => {
              const styleClass =
                line.variant === 'greeting'
                  ? 'font-display text-2xl sm:text-3xl font-semibold text-[#ffcf87]'
                  : line.variant === 'highlight'
                    ? 'text-[15px] sm:text-base leading-relaxed text-[#fff5e8] font-medium'
                    : line.variant === 'signature'
                      ? 'pt-2 font-display italic text-lg sm:text-xl text-[#e09f5a]'
                      : 'text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#ebd7c3]/90';

              return (
                <motion.p
                  key={`${replayKey}-${index}`}
                  initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ duration: 0.72, ease: 'easeOut' }}
                  className={styleClass}
                >
                  {line.text}
                </motion.p>
              );
            })}

            {!isDone && activeCooldownMs > 0 && (
              <div className="pt-2 flex items-center gap-2.5">
                <div className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    key={`cd-${replayKey}-${visibleCount}`}
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: activeCooldownMs / 1000, ease: 'linear' }}
                    className="h-full bg-gradient-to-r from-[#b86f38] via-[#e09f5a] to-[#ffdfaa]"
                  />
                </div>
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffcf87] animate-ping" />
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Footer Controls */}
        <AnimatePresence>
          {isDone && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-[#e09f5a]/25 pt-4"
            >
              <button
                type="button"
                onClick={handleReplay}
                className="flex items-center gap-1.5 rounded-full border border-[#e09f5a]/45 bg-white/[0.05] px-4 py-2 text-xs font-medium text-[#faeee0] transition active:scale-95 hover:border-[#ffcf87]/80"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Message
              </button>

              <button
                type="button"
                onClick={onBackToCake}
                className="flex items-center gap-1.5 rounded-full border border-[#d88344]/50 bg-[#572911]/75 px-4 py-2 text-xs font-medium text-[#fff2e0] transition active:scale-95 hover:bg-[#733717]/90"
              >
                <Cake className="h-3.5 w-3.5" />
                Play Cake Game Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
