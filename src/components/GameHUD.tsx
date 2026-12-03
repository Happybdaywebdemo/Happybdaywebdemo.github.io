import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Wind, Mic, Mail, Flame, Move3d, Trophy } from 'lucide-react';
import { GameStage } from './Birthday3DWorld';
import { birthdayAudio } from '../utils/audio';

interface GameHUDProps {
  stage: GameStage;
  score: number;
  combo: number;
  poppedCount: number;
  totalBalloons: number;
  lastWish: string | null;
  windForceRef: React.MutableRefObject<number>;
  cutBarRef: React.RefObject<HTMLDivElement | null>;
  cutPctRef: React.RefObject<HTMLSpanElement | null>;
  onLightsOnButton: () => void;
  onReadyComplete: () => void;
  onCandlesBlown: () => void;
  onAutoSliceCake: () => void;
  onProceedToEnvelope: () => void;
  onOpenEnvelopeButton: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stage,
  score,
  combo,
  poppedCount,
  totalBalloons,
  lastWish,
  windForceRef,
  cutBarRef,
  cutPctRef,
  onLightsOnButton,
  onReadyComplete,
  onCandlesBlown,
  onAutoSliceCake,
  onProceedToEnvelope,
  onOpenEnvelopeButton,
}) => {
  const [holdingBlow, setHoldingBlow] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micHint, setMicHint] = useState<string | null>(null);

  // Ready Question mini-game state
  const [noClicks, setNoClicks] = useState(0);
  const [noOffset, setNoOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [acceptedSurprise, setAcceptedSurprise] = useState(false);

  const windBarElRef = useRef<HTMLDivElement | null>(null);
  const windPctElRef = useRef<HTMLSpanElement | null>(null);
  const holdingBlowRef = useRef(false);
  const micActiveRef = useRef(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);

  holdingBlowRef.current = holdingBlow;
  micActiveRef.current = micActive;

  // Reset ready question state when entering ready-question
  useEffect(() => {
    if (stage === 'ready-question') {
      setNoClicks(0);
      setNoOffset({ x: 0, y: 0 });
      setAcceptedSurprise(false);
    }
  }, [stage]);

  const moveNoButtonAway = () => {
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const angle = (angles[Math.floor(Math.random() * angles.length)] * Math.PI) / 180;
    const radiusX = 75 + Math.random() * 45;
    const radiusY = 65 + Math.random() * 55;
    let nextX = Math.round(Math.cos(angle) * radiusX);
    let nextY = Math.round(Math.sin(angle) * radiusY);
    if (Math.abs(nextX - noOffset.x) < 40 && Math.abs(nextY - noOffset.y) < 35) {
      nextX = -nextX || 85;
      nextY = -nextY || -70;
    }
    setNoOffset({ x: nextX, y: nextY });
  };

  const handleNoTap = (e: React.PointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (noClicks === 0) {
      setNoClicks(1);
    } else if (noClicks === 1) {
      setNoClicks(2);
      moveNoButtonAway();
    } else {
      moveNoButtonAway();
    }
  };

  const handleYesClick = () => {
    if (acceptedSurprise) return;
    setAcceptedSurprise(true);
    birthdayAudio.playEnvelopeOpenSound();
    confetti({
      particleCount: 65,
      spread: 85,
      origin: { y: 0.55 },
      colors: ['#ffcf87', '#e09f5a', '#b86f38', '#fff4e0'],
    });
    window.setTimeout(() => {
      onReadyComplete();
    }, 1450);
  };

  // 60fps Hold-to-Blow loop updating DOM & windForceRef with zero React re-renders
  useEffect(() => {
    if (stage !== 'cake-blow') {
      setHoldingBlow(false);
      windForceRef.current = 0;
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let blownTriggered = false;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (holdingBlowRef.current) {
        windForceRef.current = Math.min(1, windForceRef.current + dt * 1.45);
      } else if (!micActiveRef.current && windForceRef.current > 0) {
        windForceRef.current = Math.max(0, windForceRef.current - dt * 1.1);
      }

      const pct = Math.round(windForceRef.current * 100);
      if (windBarElRef.current) {
        windBarElRef.current.style.width = `${pct}%`;
      }
      if (windPctElRef.current) {
        windPctElRef.current.textContent = `${pct}%`;
      }

      if (windForceRef.current >= 1 && !blownTriggered) {
        blownTriggered = true;
        setHoldingBlow(false);
        birthdayAudio.playBlowCandlesSound();
        onCandlesBlown();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage, windForceRef, onCandlesBlown]);

  // Cleanup mic on leave
  useEffect(() => {
    if (stage !== 'cake-blow') {
      if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
      if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
      setMicActive(false);
    }
  }, [stage]);

  const handleEnableMic = async () => {
    if (micActive || stage !== 'cake-blow') return;
    setMicHint(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicActive(true);

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;

        if (avg > 38) {
          windForceRef.current = Math.min(1, windForceRef.current + 0.08);
          if (windForceRef.current >= 1) {
            ctx.close().catch(() => {});
            birthdayAudio.playBlowCandlesSound();
            onCandlesBlown();
            return;
          }
        } else {
          windForceRef.current = Math.max(0, windForceRef.current - 0.025);
        }
        micRafRef.current = requestAnimationFrame(loop);
      };
      micRafRef.current = requestAnimationFrame(loop);
    } catch {
      setMicHint('Mic blocked — press & hold the Blow button below!');
    }
  };

  if (stage === 'letter-open') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 select-none">
      {/* Top Section: Score Bar + Non-overlapping Top Stage Prompt */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2 min-h-[42px]">
          {stage !== 'dark-room' ? (
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-[#e09f5a]/40 bg-[#1a0d06]/92 px-3.5 py-2 shadow-[0_0_24px_rgba(224,159,90,0.2)]"
            >
              <Trophy className="h-4 w-4 text-[#ffcf87]" />
              <div className="leading-tight">
                <div className="text-[10px] uppercase tracking-wider text-[#d9bfa8]/75">
                  Party Score
                </div>
                <div className="text-sm font-bold text-[#fff3e0] tabular-nums">
                  {score.toLocaleString()}
                </div>
              </div>
              {combo > 1 && (
                <span className="ml-1 rounded-full bg-[#e09f5a]/25 border border-[#ffcf87]/50 px-2 py-0.5 text-[10px] font-bold text-[#ffcf87] animate-pulse">
                  x{combo}
                </span>
              )}
            </motion.div>
          ) : (
            <div />
          )}
        </div>

        {/* Stage Header tucked cleanly at top so center 3D viewport stays 100% clear on mobile */}
        <div className="flex flex-col items-center pointer-events-none text-center px-2">
          {stage === 'dark-room' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 max-w-sm"
            >
              <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#faeee0]">
                <span className="block text-gold-shimmer italic text-2xl sm:text-3xl mb-1">
                  Happy 18th Birthday, Kaashvi ✨
                </span>
                Tap the glowing bulb
              </h1>
            </motion.div>
          )}

          {stage === 'balloons' && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="font-script text-3xl sm:text-5xl text-gold-shimmer drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
                Pop the Balloons!
              </h2>
              <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-[#e09f5a]/40 bg-[#1b0d06]/85 px-4 py-1 text-xs font-semibold text-[#faeee0] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#ffcf87] animate-ping" />
                {poppedCount} / {totalBalloons} Popped
              </div>

              <AnimatePresence>
                {lastWish && (
                  <motion.div
                    key={lastWish + poppedCount}
                    initial={{ opacity: 0, y: 8, scale: 0.85 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mt-1.5 text-xs sm:text-sm font-semibold text-[#ffcf87] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                  >
                    +250 • {lastWish}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {stage === 'cake-blow' && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faeee0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                Make a Wish, <span className="text-gold-shimmer">Kaashvi</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#e6cab0]/90 mt-0.5 drop-shadow">
                Hold Blow (or use Mic) until Wind Power hits 100%
              </p>
            </motion.div>
          )}

          {stage === 'cake-cut' && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faeee0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                Slice the <span className="text-gold-shimmer">Cake!</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#e6cab0]/90 mt-0.5 drop-shadow">
                Swipe across the cake or tap Slice below
              </p>
            </motion.div>
          )}

          {stage === 'cake-sliced' && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffcf87]/60 bg-[#3a1c0c]/90 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ffcf87] shadow-[0_0_24px_rgba(255,207,135,0.4)]">
                ✨ Perfect Cut! +1,000
              </span>
              <h2 className="mt-1.5 font-script text-3xl sm:text-5xl text-gold-shimmer drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                Happy 18th Birthday, Kaashvi!
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[#e6cab0]/90">
                <Move3d className="h-3.5 w-3.5 text-[#ffcf87]" />
                Drag anywhere to rotate &amp; view the cake
              </p>
            </motion.div>
          )}

          {stage === 'letter-envelope' && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="font-script text-3xl sm:text-5xl text-gold-shimmer drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                For Kaashvi
              </h2>
              <p className="text-xs sm:text-sm text-[#e6cab0]/90 mt-0.5">
                Tap the floating wax-seal envelope to read
              </p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Interactive "Are you ready for the surprise kaash?" Card */}
      {stage === 'ready-question' && (
        <div className="pointer-events-auto my-auto flex w-full max-w-sm mx-auto flex-col items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="w-full rounded-3xl border border-[#e09f5a]/50 bg-[#1e0f07]/94 p-6 sm:p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
          >
            <AnimatePresence mode="wait">
              {!acceptedSurprise ? (
                <motion.div
                  key="question"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-snug text-[#faeee0]">
                    Are you ready for the surprise,{' '}
                    <span className="text-gold-shimmer">Kaash?</span>
                  </h2>

                  <div className="mt-2 min-h-[26px]">
                    <AnimatePresence mode="wait">
                      {noClicks === 1 && (
                        <motion.p
                          key="why-no"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-semibold text-[#ffcf87]"
                        >
                          Why No?
                        </motion.p>
                      )}
                      {noClicks >= 2 && (
                        <motion.p
                          key="no-more"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-semibold text-[#ffbe78]"
                        >
                          I won&apos;t let you press No again!
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Interactive Yes / Runaway No Playground */}
                  <div className="relative mt-5 flex min-h-[120px] w-full items-center justify-center gap-4">
                    <motion.button
                      type="button"
                      onClick={handleYesClick}
                      whileTap={{ scale: 0.94 }}
                      animate={{
                        scale: noClicks >= 2 ? [1, 1.07, 1] : 1,
                      }}
                      transition={{
                        scale: { duration: 1.4, repeat: noClicks >= 2 ? Infinity : 0 },
                      }}
                      className="btn-sheen relative z-10 overflow-hidden rounded-full border border-[#ffcf87]/70 bg-gradient-to-r from-[#5e2d13] via-[#964f21] to-[#c47a3e] px-8 py-3 text-sm font-semibold text-[#fff6eb] shadow-[0_0_26px_rgba(224,159,90,0.45)]"
                    >
                      Yes ✨
                    </motion.button>

                    <motion.button
                      type="button"
                      onPointerDown={noClicks >= 2 ? handleNoTap : undefined}
                      onMouseEnter={noClicks >= 2 ? moveNoButtonAway : undefined}
                      onClick={handleNoTap}
                      animate={
                        noClicks >= 2
                          ? {
                              x: noOffset.x,
                              y: [noOffset.y - 6, noOffset.y + 6, noOffset.y - 6],
                            }
                          : noClicks === 1
                            ? { x: [0, -6, 6, -4, 4, 0], y: 0 }
                            : { x: 0, y: 0 }
                      }
                      transition={
                        noClicks >= 2
                          ? {
                              x: { type: 'spring', stiffness: 450, damping: 20 },
                              y: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                            }
                          : { duration: 0.35 }
                      }
                      className="relative z-20 rounded-full border border-[#e09f5a]/40 bg-[#2e170b]/90 px-7 py-3 text-sm font-medium text-[#e8d1ba] shadow-lg transition hover:border-[#e09f5a]/75 touch-none"
                    >
                      No
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="good-girl"
                  initial={{ opacity: 0, scale: 0.82 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="py-6"
                >
                  <p className="font-script text-5xl sm:text-6xl text-gold-shimmer drop-shadow-[0_4px_20px_rgba(255,207,135,0.45)]">
                    Good Girl ✨
                  </p>
                  <p className="mt-2 text-sm text-[#e6cab0]/90">
                    Bringing out your cake...
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      {/* Bottom Interactive Game Controls */}
      <div className="flex flex-col items-center gap-2.5 w-full max-w-xs mx-auto pb-2">
        {stage === 'dark-room' && (
          <motion.button
            type="button"
            onClick={() => {
              birthdayAudio.playLightSwitchSound();
              birthdayAudio.startBackgroundMusic();
              onLightsOnButton();
            }}
            whileTap={{ scale: 0.95 }}
            className="pointer-events-auto btn-sheen relative overflow-hidden w-full rounded-full border border-[#ffcf87]/65 bg-gradient-to-r from-[#592b12] via-[#8d491e] to-[#b86f38] px-7 py-4 text-sm font-semibold text-[#fff6eb] shadow-[0_0_38px_rgba(224,159,90,0.45)]"
          >
            ✨ Turn On the Lights
          </motion.button>
        )}

        {stage === 'cake-blow' && (
          <div className="pointer-events-auto flex w-full flex-col items-center gap-2.5">
            {/* Real-time Wind Blow Gauge (direct DOM ref update, zero React lag) */}
            <div className="w-full rounded-2xl border border-[#e09f5a]/40 bg-[#1a0d06]/92 p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#ffcf87]">
                <span className="flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" /> Wind Power
                </span>
                <span ref={windPctElRef}>0%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  ref={windBarElRef}
                  className="h-full bg-gradient-to-r from-[#b86f38] via-[#e09f5a] to-[#fff0c4]"
                  style={{ width: '0%' }}
                />
              </div>
            </div>

            <button
              type="button"
              onPointerDown={() => setHoldingBlow(true)}
              onPointerUp={() => setHoldingBlow(false)}
              onPointerLeave={() => setHoldingBlow(false)}
              onPointerCancel={() => setHoldingBlow(false)}
              className="btn-sheen relative overflow-hidden flex w-full items-center justify-center gap-2 rounded-full border border-[#ffcf87]/65 bg-gradient-to-r from-[#592b12] via-[#8d491e] to-[#b86f38] px-6 py-3.5 text-sm font-semibold text-[#fff6eb] shadow-[0_0_30px_rgba(224,159,90,0.45)] active:scale-95 select-none touch-none"
            >
              <Wind className="h-4 w-4" />
              {holdingBlow ? 'Blowing Candles... Keep Holding!' : 'Hold to Blow 18 Candles'}
            </button>

            <button
              type="button"
              onClick={handleEnableMic}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                micActive
                  ? 'border-[#ffcf87] bg-[#e09f5a]/25 text-[#fff0db] animate-pulse'
                  : 'border-[#e09f5a]/30 bg-[#1b0e07]/80 text-[#dec8b3]'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              {micActive ? 'Mic Active — Blow Now!' : 'Or Blow via Microphone'}
            </button>
            {micHint && <p className="text-center text-xs text-[#ffbe78]">{micHint}</p>}
          </div>
        )}

        {stage === 'cake-cut' && (
          <div className="pointer-events-auto flex w-full flex-col items-center gap-2.5">
            <div className="w-full rounded-2xl border border-[#e09f5a]/40 bg-[#1a0d06]/92 p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#ffcf87]">
                <span>🔪 Cut Progress</span>
                <span ref={cutPctRef}>0%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  ref={cutBarRef}
                  className="h-full bg-gradient-to-r from-[#b86f38] via-[#e09f5a] to-[#fff0c4]"
                  style={{ width: '0%' }}
                />
              </div>
            </div>

            <motion.button
              type="button"
              onClick={() => {
                birthdayAudio.playCakeCutSound();
                onAutoSliceCake();
              }}
              whileTap={{ scale: 0.95 }}
              className="btn-sheen relative overflow-hidden flex w-full items-center justify-center gap-2 rounded-full border border-[#ffcf87]/65 bg-gradient-to-r from-[#5e2d13] via-[#964f21] to-[#c47a3e] px-6 py-3.5 text-sm font-semibold text-[#fff6eb] shadow-[0_0_32px_rgba(224,159,90,0.45)]"
            >
              🎂 Slice the Cake
            </motion.button>
          </div>
        )}

        {stage === 'cake-sliced' && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 }}
            onClick={onProceedToEnvelope}
            whileTap={{ scale: 0.95 }}
            className="pointer-events-auto btn-sheen relative overflow-hidden flex w-full items-center justify-center gap-2 rounded-full border border-[#ffdfaa]/75 bg-gradient-to-r from-[#683214] via-[#a35724] to-[#cf8444] px-6 py-4 text-sm font-semibold text-[#fff8ee] shadow-[0_0_36px_rgba(255,203,125,0.5)]"
          >
            <Mail className="h-4 w-4" />
            Continue to Your Letter
          </motion.button>
        )}

        {stage === 'letter-envelope' && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => {
              birthdayAudio.playEnvelopeOpenSound();
              onOpenEnvelopeButton();
            }}
            whileTap={{ scale: 0.95 }}
            className="pointer-events-auto btn-sheen relative overflow-hidden flex w-full items-center justify-center gap-2 rounded-full border border-[#ffdfaa]/75 bg-gradient-to-r from-[#683214] via-[#a35724] to-[#cf8444] px-6 py-4 text-sm font-semibold text-[#fff8ee] shadow-[0_0_36px_rgba(255,203,125,0.5)]"
          >
            <Mail className="h-4 w-4" />
            Unseal Birthday Letter
          </motion.button>
        )}
      </div>
    </div>
  );
};
