'use client';

import { useState } from 'react';
import { useMusic } from '@/context/MusicContext';

// The Brainy Bunch logo rebuilt from its pieces (public/intro), so each face
// can move on its own.
//   intro: faces pop in one by one, then the title slams in (used by IntroSplash)
//   idle:  faces take turns doing a little hop; tap a face to make it bounce

// Pop-in order: corners, then edges, then the centre face last.
const POP_ORDER = [0, 4, 1, 5, 8, 6, 2, 7, 3];

// The wordmark is set in Chewy (the logo's own typeface). Each letter gets a
// small tilt and lift to keep the hand-made bounce of the original artwork.
const TITLE = 'Brainy Bunch';
const BOUNCE: Array<[number, number]> = [
  [-7, 0.02], [-3, -0.03], [3, 0.01], [-4, -0.02], [5, 0.02], [-2, -0.02],
  [0, 0],
  [-6, -0.03], [3, 0.02], [-3, -0.02], [4, 0.01], [-5, -0.02],
];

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
      <span aria-hidden="true" className="live-logo-title">
        {TITLE.split('').map((ch, i) => (
          <span
            key={i}
            className={ch === ' ' ? 'live-logo-space' : 'live-logo-letter'}
            style={{
              transform: `translateY(${BOUNCE[i][1]}em) rotate(${BOUNCE[i][0]}deg)`,
              animationDelay: `${2.5 + i * 0.045}s`,
            }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        ))}
      </span>
    </div>
  );
}
