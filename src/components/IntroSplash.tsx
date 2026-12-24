'use client';

import { useCallback, useEffect, useState } from 'react';
import LiveLogo from './LiveLogo';

// An 80s TV-show opening: synthwave sunset, neon grid, the bunch popping in,
// then the title slams in. Plays once per browser session, about 4.5 seconds,
// and any tap or key skips it. Skipped entirely for reduced-motion users.

const SEEN_KEY = 'brainybunch_intro_seen';
const DURATION_MS = 4600;
const EXIT_MS = 600;

export default function IntroSplash() {
  const [phase, setPhase] = useState<'hidden' | 'playing' | 'leaving'>('hidden');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || sessionStorage.getItem(SEEN_KEY)) return;
    sessionStorage.setItem(SEEN_KEY, '1');
    // Start on the next frame so the server-rendered page never flashes it.
    const raf = requestAnimationFrame(() => setPhase('playing'));
    return () => cancelAnimationFrame(raf);
  }, []);

  const leave = useCallback(() => {
    setPhase((p) => (p === 'playing' ? 'leaving' : p));
  }, []);

  useEffect(() => {
    if (phase === 'playing') {
      const t = setTimeout(leave, DURATION_MS);
      const onKey = () => leave();
      window.addEventListener('keydown', onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener('keydown', onKey);
      };
    }
    if (phase === 'leaving') {
      const t = setTimeout(() => setPhase('hidden'), EXIT_MS);
      return () => clearTimeout(t);
    }
  }, [phase, leave]);

  if (phase === 'hidden') return null;

  return (
    <div
      className={`intro ${phase === 'leaving' ? 'intro-leaving' : ''}`}
      onPointerDown={leave}
      role="presentation"
    >
      <div aria-hidden="true" className="intro-stars" />
      <div aria-hidden="true" className="intro-sun" />
      <div aria-hidden="true" className="intro-floor">
        <div className="intro-grid" />
      </div>

      <div className="intro-stage">
        <LiveLogo mode="intro" width="min(78vw, 380px, 40vh)" />
        <p className="intro-tagline">Who&apos;s the smartest in the bunch?</p>
      </div>

      <div aria-hidden="true" className="intro-scanlines" />

      <button type="button" onClick={leave} className="intro-skip">
        Tap to skip
      </button>
    </div>
  );
}
