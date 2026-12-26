'use client';

import { useEffect, useRef, useState } from 'react';

// "Watch the demo" link on the landing page and its full-screen player.
export default function TrailerButton() {
  const [open, setOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 inline-flex items-center gap-2 rounded-full border-2 border-gold/70 bg-black/30 px-4 py-2 font-display text-xs text-gold"
      >
        <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] text-accent">▶</span>
        Watch the demo
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Brainy Bunch demo video"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(false)}
        >
          <div className="relative w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <video
              ref={videoRef}
              src="/demo/holiday-trailer.mp4"
              poster="/demo/holiday-trailer-poster.jpg"
              className="w-full rounded-2xl shadow-2xl"
              style={{ aspectRatio: '9 / 16', maxHeight: '82vh' }}
              controls
              autoPlay
              playsInline
            />
            <div className="mt-3 flex gap-2">
              <a
                href="/demo/brainy-bunch-holiday-trailer.mp4"
                download
                className="btn-secondary flex-1 text-center text-sm py-2"
              >
                Download
              </a>
              <button type="button" onClick={() => setOpen(false)} className="btn-primary flex-1 text-sm py-2">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
