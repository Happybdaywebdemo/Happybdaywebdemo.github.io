/**
 * Audio engine for Kaashvi's 18th Birthday site.
 *
 * Uses the uploaded Yung Kai - Blue (Instrumental) track at:
 * public/audio/blue-yung-kai.aac
 * Includes a built-in Web Audio fallback melody if the audio fails to load.
 */

const CUSTOM_SONG_PATH = `${import.meta.env.BASE_URL}audio/blue-yung-kai.aac`;

// Note frequencies in Hz for the fallback Happy Birthday melody
const NOTES: Record<string, number> = {
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

const MELODY: Array<[keyof typeof NOTES, number]> = [
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
  ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2.5],
];

class BirthdayAudioManager {
  private ctx: AudioContext | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private customAudioFailed = false;
  private usingCustomAudio = false;
  private isPlayingMusic = false;
  private isMuted = false;
  private melodyTimer: number | null = null;
  private noteIndex = 0;
  private unlockListenerAttached = false;
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      this.initCustomAudio();
    }
  }

  private initCustomAudio(): HTMLAudioElement {
    if (this.customAudio) return this.customAudio;
    const audio = new Audio(CUSTOM_SONG_PATH);
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0.2;

    audio.addEventListener(
      'error',
      () => {
        this.customAudioFailed = true;
        this.usingCustomAudio = false;
        if (this.isPlayingMusic && !this.isMuted) {
          this.startFallbackMelody();
        }
        this.notify();
      },
      { once: true }
    );

    this.customAudio = audio;
    return audio;
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getState() {
    return {
      isPlaying: this.isPlayingMusic && !this.isMuted,
      isMuted: this.isMuted,
      usingCustomAudio: this.usingCustomAudio,
    };
  }

  private attachUnlockRetry() {
    if (this.unlockListenerAttached || typeof window === 'undefined') return;
    this.unlockListenerAttached = true;

    const retry = () => {
      this.unlockListenerAttached = false;
      window.removeEventListener('click', retry, true);
      window.removeEventListener('touchend', retry, true);
      if (this.isPlayingMusic && !this.isMuted && !this.customAudioFailed) {
        this.tryPlayCustomAudio();
      }
    };

    window.addEventListener('click', retry, true);
    window.addEventListener('touchend', retry, true);
  }

  private tryPlayCustomAudio() {
    const audio = this.initCustomAudio();
    audio.volume = 0.2;
    audio.muted = this.isMuted;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          this.usingCustomAudio = true;
          this.stopFallbackMelody();
          this.notify();
        })
        .catch((err: unknown) => {
          const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
          if (name === 'NotAllowedError') {
            // Browser blocked autoplay (e.g. pointerdown instead of click); retry on next tap
            this.attachUnlockRetry();
          } else if (!this.customAudioFailed) {
            // Decode/unsupported codec fallback (e.g. raw ADTS .aac on Firefox)
            this.customAudioFailed = true;
            this.usingCustomAudio = false;
            if (this.isPlayingMusic && !this.isMuted) {
              this.startFallbackMelody();
            }
            this.notify();
          }
        });
    } else {
      this.usingCustomAudio = true;
      this.notify();
    }
  }

  /**
   * Starts background music cleanly at 20% volume; retries on next tap if blocked
   * by strict autoplay policy, and falls back to Web Audio melody only on media error.
   */
  public startBackgroundMusic(): void {
    this.ensureContext();
    if (this.isPlayingMusic) {
      if (!this.isMuted && !this.customAudioFailed && this.customAudio?.paused) {
        this.tryPlayCustomAudio();
      }
      return;
    }

    this.isPlayingMusic = true;
    this.isMuted = false;

    if (this.customAudioFailed) {
      this.usingCustomAudio = false;
      this.startFallbackMelody();
      this.notify();
      return;
    }

    this.tryPlayCustomAudio();
  }

  private startFallbackMelody() {
    this.stopFallbackMelody();
    this.noteIndex = 0;

    const scheduleNext = () => {
      if (!this.isPlayingMusic || this.isMuted) return;

      const [noteName, beats] = MELODY[this.noteIndex];
      this.playMusicBoxNote(NOTES[noteName], beats * 0.45);

      this.noteIndex = (this.noteIndex + 1) % MELODY.length;
      const pauseMs = beats * 460 + (this.noteIndex === 0 ? 1100 : 0);
      this.melodyTimer = window.setTimeout(scheduleNext, pauseMs);
    };

    scheduleNext();
  }

  private stopFallbackMelody() {
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  private playMusicBoxNote(freq: number, duration: number) {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 2, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.015, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.6);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.35);

    osc.connect(gain);
    subOsc.connect(subGain);
    subGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + duration + 0.4);
    subOsc.stop(now + duration + 0.4);
  }

  public toggleMute(): void {
    this.ensureContext();
    this.isMuted = !this.isMuted;

    if (!this.customAudioFailed && this.customAudio) {
      this.customAudio.muted = this.isMuted;
      if (!this.isMuted && this.customAudio.paused && this.isPlayingMusic) {
        this.tryPlayCustomAudio();
      }
    } else {
      if (this.isMuted) {
        this.stopFallbackMelody();
      } else if (this.isPlayingMusic) {
        this.startFallbackMelody();
      }
    }
    this.notify();
  }

  public playLightSwitchSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;

    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(240, now);
    clickOsc.frequency.exponentialRampToValueAtTime(90, now + 0.04);
    clickGain.gain.setValueAtTime(0.25, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    clickOsc.connect(clickGain).connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.06);

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.06 + i * 0.06);
      g.gain.setValueAtTime(0.001, now + 0.06 + i * 0.06);
      g.gain.linearRampToValueAtTime(0.09, now + 0.1 + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2 + i * 0.1);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + 0.06 + i * 0.06);
      osc.stop(now + 1.4 + i * 0.1);
    });
  }

  public playBalloonPopSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880 + Math.random() * 260, now + 0.03);
    cg.gain.setValueAtTime(0.08, now + 0.03);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    chime.connect(cg).connect(ctx.destination);
    chime.start(now + 0.03);
    chime.stop(now + 0.32);
  }

  public playBlowCandlesSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;

    const bufferSize = ctx.sampleRate * 0.65;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.6);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.65);
  }

  public playCakeCutSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.85);
    });
  }

  public playEnvelopeOpenSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;

    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }
}

export const birthdayAudio = new BirthdayAudioManager();
