'use client';

import { useState } from 'react';
import { useMusic } from '@/context/MusicContext';

// The Brainy Bunch logo rebuilt from its pieces (public/intro), so each face
// can move on its own.
//   intro: faces pop in one by one, then the title slams in (used by IntroSplash)
//   idle:  faces take turns doing a little hop; tap a face to make it bounce

// Pop-in order: corners, then edges, then the centre face last.
const POP_ORDER = [0, 4, 1, 5, 8, 6, 2, 7, 3];

interface Props {
  mode: 'intro' | 'idle';
  className?: string;
  /** CSS width of the whole logo, e.g. "min(80vw, 360px)". */
  width?: string;
}

export default function LiveLogo({ mode, className = '', width = '240px' }: Props) {
  const { blip } = useMusic();
  const [bouncing, setBouncing] = useState<number | null>(null);

  const bounce = (i: number) => {
    blip(i);
    setBouncing(null);
    requestAnimationFrame(() => setBouncing(i));
  };

  return (
    <div className={`live-logo ll-${mode} ${className}`} style={{ ['--logo-w' as string]: width }}>
      <div className="live-logo-grid">
        {Array.from({ length: 9 }, (_, i) => {
          const style = mode === 'intro'
            ? { animationDelay: `${0.5 + POP_ORDER[i] * 0.13}s, ${2.55 + (i % 3) * 0.08 + Math.floor(i / 3) * 0.08}s` }
            : { animationDelay: `${(i * 1.7) % 9}s` };
          const face = (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/intro/face-${i}.webp`} alt="" draggable={false} className="live-logo-face" style={style} />
          );
          return mode === 'idle' ? (
            <button
              key={i}
              type="button"
              aria-label={`Bunch member ${i + 1}: tap to make them bounce`}
              onClick={() => bounce(i)}
              onAnimationEnd={(e) => { if (e.target === e.currentTarget) setBouncing(null); }}
              className={`live-logo-tap ${bouncing === i ? 'boing' : ''}`}
            >
              {face}
            </button>
          ) : (
            <span key={i} className="live-logo-tap">{face}</span>
          );
        })}
      </div>
      <div className="live-logo-title-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/intro/title.webp" alt="" draggable={false} className="live-logo-title" />
        {mode === 'intro' && <span aria-hidden="true" className="live-logo-glint" />}
      </div>
    </div>
  );
}
