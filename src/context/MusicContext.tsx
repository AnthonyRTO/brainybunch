'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

// Brainy Bunch theme: an original late-60s family-sitcom tune in F major
// (walking bass, "ba-ba" harmony stabs, a jangly vibraphone lead, brushes and
// tambourine), opening with a "ta-da" chord. It is generated live with Web
// Audio, so there are no audio files and nothing to license. Browsers block
// autoplay, so the music starts on the player's first tap or key press.

const STORAGE_KEY = 'brainybunch_music';
const FULL_VOLUME = 0.2;
const DUCKED_VOLUME = 0.07;
const BPM = 126;
const STEP = 60 / BPM / 2; // eighth notes, 8 per bar
const SWING = 0.18; // push every off-beat eighth a little late
const INTRO_STEPS = 8; // one bar of "ta-da" before the loop

interface Chord {
  root: number; // bass note
  third: number; // 3 = minor, 4 = major
  pad: number[]; // close voicing for the "ba-ba" stabs
}

const F: Chord = { root: 41, third: 4, pad: [57, 60, 65] };
const DM7: Chord = { root: 38, third: 3, pad: [57, 60, 65] };
const GM7: Chord = { root: 43, third: 3, pad: [58, 62, 65] };
const C7: Chord = { root: 36, third: 4, pad: [58, 64, 67] };
const BB: Chord = { root: 46, third: 4, pad: [58, 62, 65] };

// 8 bars; bar 7 splits Gm7 | C7. Each entry is [first half, second half].
const BARS: Array<[Chord, Chord]> = [
  [F, F], [DM7, DM7], [GM7, GM7], [C7, C7],
  [F, F], [BB, BB], [GM7, C7], [F, F],
];

// Original melody, one note per eighth (0 = rest). Plays on the first pass
// of the 8 bars; the second pass leaves room for the harmonies.
const MELODY: number[] = [
  69, 0, 72, 0, 77, 0, 76, 74,
  72, 0, 0, 69, 0, 0, 65, 0,
  70, 0, 74, 0, 79, 0, 77, 74,
  76, 0, 0, 0, 72, 0, 0, 0,
  69, 72, 77, 0, 76, 77, 79, 0,
  74, 0, 77, 0, 74, 0, 70, 0,
  67, 70, 74, 0, 76, 0, 79, 0,
  77, 0, 0, 0, 0, 0, 0, 0,
];
// Second pass: a gentle answering line, long notes only.
const ANSWER: number[] = [
  81, 0, 0, 0, 0, 0, 0, 0,
  77, 0, 0, 0, 0, 0, 0, 0,
  82, 0, 0, 0, 79, 0, 0, 0,
  76, 0, 0, 0, 0, 0, 0, 0,
  81, 0, 0, 0, 0, 0, 0, 0,
  82, 0, 0, 0, 77, 0, 0, 0,
  79, 0, 0, 0, 76, 0, 0, 0,
  77, 0, 0, 0, 0, 0, 0, 0,
];
const LOOP_STEPS = BARS.length * 8 * 2;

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
      const swing = this.step % 2 === 1 ? STEP * SWING : 0;
      if (this.step < INTRO_STEPS) this.introTick(this.step, this.next + swing);
      else this.tick(this.step - INTRO_STEPS, this.next + swing);
      this.next += STEP;
      this.step++;
    }
  }

  // "Ta-da!": a snare roll into a big F6/9 chord with a bell on top.
  private introTick(s: number, t: number) {
    if (s === 0) {
      for (let k = 0; k < 8; k++) this.noise(t + k * STEP * 0.5, 0.03 + k * 0.012, 1800, 0.06, 'bandpass');
    }
    if (s === 4) {
      this.kick(t);
      [53, 57, 62, 65, 67, 72].forEach((m) => this.ba(m, t, STEP * 7, 0.05));
      this.bell(81, t, 1.6, 0.14);
      this.pluckBass(41, t, STEP * 3);
      this.noise(t, 0.12, 6000, 0.5);
    }
  }

  private tick(i: number, t: number) {
    const s = i % LOOP_STEPS;
    const bar = Math.floor(s / 8) % BARS.length;
    const beat = s % 8;
    const secondPass = s >= BARS.length * 8;
    const [first, second] = BARS[bar];
    const chord = beat < 4 ? first : second;
    const nextRoot = BARS[(bar + 1) % BARS.length][0].root;

    // Walking bass on every beat: root, third, fifth, then lead into the next chord.
    if (beat % 2 === 0) {
      let m: number;
      if (first !== second) m = beat === 0 || beat === 4 ? chord.root : beat === 2 ? chord.root + chord.third : nextRoot - 1;
      else m = [chord.root, chord.root + chord.third, chord.root + 7, nextRoot + (nextRoot > chord.root ? -1 : 1)][beat / 2];
      this.pluckBass(m, t, STEP * 1.8);
    }

    // "Ba-ba" harmony stabs on beats 2 and 4 (and a pickup on the "and" of 4).
    if (beat === 2 || beat === 6) chord.pad.forEach((m) => this.ba(m, t, STEP * 1.4, 0.045));
    if (beat === 7 && secondPass) chord.pad.forEach((m) => this.ba(m, t, STEP * 0.8, 0.03));

    // Lead: the tune on the first pass, a soft answering line on the second.
    const lead = (secondPass ? ANSWER : MELODY)[s % (BARS.length * 8)];
    if (lead) this.bell(lead, t, secondPass ? 1.4 : 0.7, secondPass ? 0.07 : 0.12);

    // Drums: kick on 1 and 3, brush snare on 2 and 4, tambourine on the off-beats.
    if (beat === 0 || beat === 4) this.kick(t);
    if (beat === 2 || beat === 6) this.noise(t, 0.09, 1800, 0.14, 'bandpass');
    if (beat % 2 === 1) this.noise(t, 0.035, 8000, 0.09);
  }

  // Round, plucked upright-style bass.
  private pluckBass(m: number, t: number, d: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = midiToHz(m);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1400, t);
    f.frequency.exponentialRampToValueAtTime(300, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f);
    f.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  // A soft vocal-ish "ba": two detuned saws through a formant-like band-pass.
  private ba(m: number, t: number, d: number, vol: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const lp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 850;
    bp.Q.value = 1.2;
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    [-6, 6].forEach((cents) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midiToHz(m);
      o.detune.value = cents;
      o.connect(bp);
      o.start(t);
      o.stop(t + d + 0.05);
    });
    bp.connect(lp);
    lp.connect(g);
    g.connect(this.master!);
  }

  // Jangly vibraphone-style bell: a sine with a quieter bright overtone.
  private bell(m: number, t: number, d: number, vol: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(this.master!);
    [[1, 1], [4, 0.18], [2, 0.25]].forEach(([mult, level]) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = midiToHz(m) * mult;
      og.gain.value = level;
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + d + 0.05);
    });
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

  private noise(t: number, vol: number, freq: number, dur: number, type: BiquadFilterType = 'highpass') {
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
    f.type = type;
    f.frequency.value = freq;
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
