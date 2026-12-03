import { useCallback, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Birthday3DWorld, GameStage } from './components/Birthday3DWorld';
import { GameHUD } from './components/GameHUD';
import { MusicControls } from './components/MusicControls';
import { BirthdayLetterModal } from './components/BirthdayLetterModal';

export function App() {
  const [stage, setStage] = useState<GameStage>('dark-room');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [poppedCount, setPoppedCount] = useState(0);
  const [totalBalloons] = useState(8);
  const [lastWish, setLastWish] = useState<string | null>(null);

  // High-frequency game gauges stored in refs for zero React re-renders at 60fps
  const windForceRef = useRef(0);
  const cutProgressRef = useRef(0);
  const cutBarRef = useRef<HTMLDivElement | null>(null);
  const cutPctRef = useRef<HTMLSpanElement | null>(null);

  const lightsOn = stage !== 'dark-room';

  const handleCutProgressUpdate = useCallback((pct: number) => {
    if (cutBarRef.current) {
      cutBarRef.current.style.width = `${pct}%`;
    }
    if (cutPctRef.current) {
      cutPctRef.current.textContent = `${pct}%`;
    }
  }, []);

  const handleLightsOn = useCallback(() => {
    setStage((prev) => {
      if (prev !== 'dark-room') return prev;
      setScore((s) => s + 500);
      confetti({
        particleCount: 75,
        spread: 105,
        origin: { y: 0.25 },
        colors: ['#ffcb7d', '#e09f5a', '#b86f38', '#fff0d6', '#7a3f1e'],
      });
      return 'ready-question';
    });
  }, []);

  const handleReadyComplete = useCallback(() => {
    setScore((s) => s + 300);
    setStage('cake-blow');
  }, []);

  const handleBalloonPop = useCallback(
    (popped: number, total: number, wish: string) => {
      setPoppedCount(popped);
      setCombo((c) => {
        const nextCombo = c + 1;
        setScore((s) => s + 250 * Math.min(nextCombo, 4));
        return nextCombo;
      });
      setLastWish(wish);

      if (popped >= total) {
        window.setTimeout(() => {
          setStage('cake-blow');
        }, 1050);
      }
    },
    []
  );

  const handleCandlesBlown = useCallback(() => {
    setScore((s) => s + 750);
    windForceRef.current = 0;
    cutProgressRef.current = 0;
    handleCutProgressUpdate(0);
    setStage('cake-cut');
  }, [handleCutProgressUpdate]);

  const handleCakeSliced = useCallback(() => {
    cutProgressRef.current = 100;
    handleCutProgressUpdate(100);
    setScore((s) => s + 1000);
    setStage('cake-sliced');

    const colors = ['#ffcf87', '#e09f5a', '#b86f38', '#fff4e0', '#8c4920'];
    confetti({ particleCount: 95, spread: 90, origin: { y: 0.56 }, colors });
    window.setTimeout(() => {
      confetti({ particleCount: 55, angle: 60, spread: 70, origin: { x: 0.1, y: 0.68 }, colors });
      confetti({ particleCount: 55, angle: 120, spread: 70, origin: { x: 0.9, y: 0.68 }, colors });
    }, 300);
  }, [handleCutProgressUpdate]);

  const handleProceedToEnvelope = useCallback(() => {
    setStage('letter-envelope');
  }, []);

  const handleEnvelopeOpen = useCallback(() => {
    setStage('letter-open');
  }, []);

  const handleBackToCake = useCallback(() => {
    windForceRef.current = 0;
    cutProgressRef.current = 0;
    handleCutProgressUpdate(0);
    setStage('cake-blow');
  }, [handleCutProgressUpdate]);

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden bg-[#0b0604] text-[#faeee0]">
      {/* Real-Time 3D WebGL Birthday Party World */}
      <Birthday3DWorld
        stage={stage}
        windForceRef={windForceRef}
        cutProgressRef={cutProgressRef}
        onLightsOn={handleLightsOn}
        onBalloonPop={handleBalloonPop}
        onCutProgressUpdate={handleCutProgressUpdate}
        onCakeSliced={handleCakeSliced}
        onEnvelopeOpen={handleEnvelopeOpen}
      />

      {/* Music Mute/Unmute Toggle */}
      <MusicControls visible={lightsOn} />

      {/* Interactive Game HUD */}
      <GameHUD
        stage={stage}
        score={score}
        combo={combo}
        poppedCount={poppedCount}
        totalBalloons={totalBalloons}
        lastWish={lastWish}
        windForceRef={windForceRef}
        cutBarRef={cutBarRef}
        cutPctRef={cutPctRef}
        onLightsOnButton={handleLightsOn}
        onReadyComplete={handleReadyComplete}
        onCandlesBlown={handleCandlesBlown}
        onAutoSliceCake={handleCakeSliced}
        onProceedToEnvelope={handleProceedToEnvelope}
        onOpenEnvelopeButton={handleEnvelopeOpen}
      />

      {/* Extended Line-by-Line Animated Birthday Letter */}
      <BirthdayLetterModal
        visible={stage === 'letter-open'}
        onBackToCake={handleBackToCake}
      />
    </main>
  );
}

export default App;
