'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

// Prime Time theme: a funky 70s game-show groove, generated live with Web Audio
// (no audio files, nothing to license). Browsers block autoplay, so the music
// starts on the player's first tap or key press when it is switched on.

const STORAGE_KEY = 'brainybunch_music';
const FULL_VOLUME = 0.2;
const DUCKED_VOLUME = 0.07;
const BPM = 108;
const STEP = 60 / BPM / 4; // sixteenth notes
// Am7 - Dm7 - G7 - Cmaj7
const PROGRESSION = [
  [57, 60, 64, 67],
  [62, 65, 69, 72],
  [55, 59, 62, 65],
  [60, 64, 67, 71],
];
const BASS_STEPS = [0, 3, 6, 8, 10, 14];

interface MusicContextValue {
  enabled: boolean;
  playing: boolean;
  toggle: () => void;
  setDucked: (ducked: boolean) => void;
  /** A short cartoon "boop" for tapping a logo face (silent when music is off). */
  blip: (n: number) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

// The on/off preference lives in localStorage; React reads it as an external store.
const prefListeners = new Set<() => void>();
const subscribePref = (cb: () => void) => {
  prefListeners.add(cb);
  return () => prefListeners.delete(cb);
};
const readPref = () => localStorage.getItem(STORAGE_KEY) !== 'off';
const writePref = (on: boolean) => {
  localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  prefListeners.forEach((cb) => cb());
};

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class ThemeEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private next = 0;
  private step = 0;
  private volume = FULL_VOLUME;

  get running() {
    return this.timer !== null;
  }

  start() {
    if (this.timer) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) this.ctx = new AC();
    const ctx = this.ctx;
    void ctx.resume();
    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master.gain.exponentialRampToValueAtTime(this.volume, ctx.currentTime + 1.5);
    this.master.connect(ctx.destination);
    this.next = ctx.currentTime + 0.06;
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      const g = this.master.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(g.value, 0.0001), now);
      g.exponentialRampToValueAtTime(0.0001, now + 0.3);
      const old = this.master;
      setTimeout(() => old.disconnect(), 400);
      this.master = null;
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(v, now + 0.6);
    }
  }

  blip(n: number) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) this.ctx = new AC();
    const ctx = this.ctx;
    void ctx.resume();
    // A-minor pentatonic, one note per face.
    const scale = [69, 72, 74, 76, 79, 81, 84, 86, 88];
    const t = ctx.currentTime + 0.01;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(midiToHz(scale[n % scale.length] - 12), t);
    o.frequency.exponentialRampToValueAtTime(midiToHz(scale[n % scale.length]), t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.25);
  }

  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.next < ctx.currentTime + 0.15) {
      this.tick(this.step, this.next);
      this.next += STEP;
      this.step++;
    }
  }

  private tick(i: number, t: number) {
    const chord = PROGRESSION[Math.floor(i / 16) % PROGRESSION.length];
    const s = i % 16;
    if (BASS_STEPS.includes(s)) this.note(chord[0] - 24 + (s === 10 ? 12 : 0), t, STEP * 1.7, 'sawtooth', 0.45, 650);
    if (s % 4 === 2) this.note(chord[((s / 2) | 0) % chord.length] + 12, t, STEP * 1.4, 'triangle', 0.16, 3200);
    if (s === 4 || s === 12) chord.forEach((m) => this.note(m, t, STEP * 1.2, 'square', 0.035, 1800));
    if (s % 4 === 0) this.kick(t);
    if (s % 2 === 1) this.noise(t, 0.05, 7000, 0.035);
    if (s === 4 || s === 12) this.noise(t, 0.16, 1500, 0.12);
  }

  private note(m: number, t: number, d: number, type: OscillatorType, vol: number, cutoff: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.value = midiToHz(m);
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f);
    f.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.8, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + 0.3);
  }

  private noise(t: number, vol: number, highpass: number, dur: number) {
    const ctx = this.ctx!;
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = this.noiseBuf;
    f.type = 'highpass';
    f.frequency.value = highpass;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }
}

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const engineRef = useRef<ThemeEngine | null>(null);
  const enabled = useSyncExternalStore(subscribePref, readPref, () => true);
  const [playing, setPlaying] = useState(false);
  const enabledRef = useRef(enabled);
  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const getEngine = () => {
    if (!engineRef.current) engineRef.current = new ThemeEngine();
    return engineRef.current;
  };

  const play = useCallback(() => {
    const engine = getEngine();
    engine.start();
    setPlaying(engine.running);
  }, []);

  const pause = useCallback(() => {
    engineRef.current?.stop();
    setPlaying(false);
  }, []);

  // Autoplay is blocked until a user gesture, so start on the first one.
  useEffect(() => {
    const onGesture = () => {
      if (enabledRef.current && !engineRef.current?.running) play();
    };
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [play]);

  // Go quiet when the tab or phone screen is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) pause();
      else if (enabledRef.current && engineRef.current) play();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [play, pause]);

  useEffect(() => () => engineRef.current?.dispose(), []);

  const toggle = useCallback(() => {
    // Switched on but still waiting for a gesture: this tap is the gesture.
    if (enabledRef.current && !engineRef.current?.running) {
      play();
      return;
    }
    const next = !enabledRef.current;
    enabledRef.current = next;
    writePref(next);
    if (next) play();
    else pause();
  }, [play, pause]);

  const setDucked = useCallback((ducked: boolean) => {
    getEngine().setVolume(ducked ? DUCKED_VOLUME : FULL_VOLUME);
  }, []);

  const blip = useCallback((n: number) => {
    if (enabledRef.current) getEngine().blip(n);
  }, []);

  return (
    <MusicContext.Provider value={{ enabled, playing, toggle, setDucked, blip }}>
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used within MusicProvider');
  return ctx;
}
