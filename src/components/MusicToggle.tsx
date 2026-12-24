'use client';

import { useMusic } from '@/context/MusicContext';

export default function MusicToggle() {
  const { enabled, playing, toggle } = useMusic();
  const showBars = enabled && playing;

  return (
    <button
      type="button"
      onClick={(e) => {
        // Keep the global "first tap starts music" listener from undoing a mute.
        e.stopPropagation();
        toggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-pressed={enabled}
      aria-label={enabled ? 'Turn theme music off' : 'Turn theme music on'}
      className="music-pill fixed top-3 right-3 z-50"
    >
      {showBars ? (
        <span aria-hidden="true" className="flex items-end gap-[2px] h-4 w-[18px] justify-center">
          <span className="eq-bar" />
          <span className="eq-bar" style={{ animationDelay: '-0.2s' }} />
          <span className="eq-bar" style={{ animationDelay: '-0.45s' }} />
        </span>
      ) : (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
          {!enabled && <path d="M3 3l18 18" />}
        </svg>
      )}
      <span>{!enabled ? 'Music off' : playing ? 'Now playing' : 'Tap to play'}</span>
    </button>
  );
}
