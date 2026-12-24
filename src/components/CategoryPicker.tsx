'use client';

import { useMemo, useState } from 'react';
import { Genre } from '@/types/game';
import { getChannels, getGenre } from '@/lib/channels';

const ICONS: Record<Genre, string> = {
  eighties_music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0 M21 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
  nineties_music: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4',
  two_thousands_music: 'M4 12h2 M8 8v8 M12 5v14 M16 8v8 M20 11v2',
  tv_shows: 'M3 7h18v12H3z M8 3l4 4l4-4',
  family_sitcoms: 'M3 11l9-8l9 8 M5 10v10h14V10 M10 20v-5h4v5',
  reality_tv: 'M12 3l2.6 5.6l6.1.7l-4.5 4.2l1.2 6L12 16.6l-5.4 2.9l1.2-6l-4.5-4.2l6.1-.7z',
  classic_movies: 'M4 4h16v16H4z M8 4v16 M16 4v16 M4 9h4 M4 15h4 M16 9h4 M16 15h4',
  holiday_movies: 'M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9c-2-4-6-4-6-1s6 1 6 1 M12 9c2-4 6-4 6-1s-6 1-6 1',
  disney_movies: 'M4 21V10h3v3h3V6h4v7h3v-3h3v11z',
  cartoons: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M8 14c1 1.5 2.5 2 4 2s3-.5 4-2 M9 9.5h.01 M15 9.5h.01',
  sports_legends: 'M8 4h8v5a4 4 0 0 1-8 0z M8 6H4a3 3 0 0 0 4 4 M16 6h4a3 3 0 0 1-4 4 M12 13v4 M8 21h8 M9 17h6',
  video_games: 'M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.5 1.6L15 14H9l-1.5 1.6A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z M7 11v3 M5.5 12.5h3 M16 12h.01 M18 13.5h.01',
  food_drinks: 'M12 21L3 6c5-3 13-3 18 0z M9 10h.01 M14 13h.01 M12 8h.01',
  world_geography: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  teen_slang: 'M4 5h16v11H9l-5 4z M8 10h.01 M12 10h.01 M16 10h.01',
  greek_mythology: 'M13 2L4 14h7l-1 8l9-12h-7z',
  world_cup_soccer: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M12 8l3.8 2.8-1.5 4.4H9.7L8.2 10.8z',
  travel_hotspots: 'M4 8h16v12H4z M9 8V5h6v3 M4 13h16 M8 20v1 M16 20v1',
  mix_it_up: 'M4 4h16v16H4z M8.5 8.5h.01 M15.5 15.5h.01 M15.5 8.5h.01 M8.5 15.5h.01 M12 12h.01',
};

interface Props {
  selected: Genre | null;
  onSelect: (genre: Genre) => void;
  disabled?: boolean;
}

export default function CategoryPicker({ selected, onSelect, disabled }: Props) {
  const [query, setQuery] = useState('');
  const channels = useMemo(() => getChannels(), []);
  const allIds = useMemo(() => Array.from(new Set(channels.flatMap((c) => c.genres))), [channels]);

  const q = query.trim().toLowerCase();
  const visible = channels
    .map((c) => ({
      ...c,
      genres: c.genres.filter((id) => {
        if (!q) return true;
        const g = getGenre(id);
        return !!g && (g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
      }),
    }))
    .filter((c) => c.genres.length > 0);

  const surprise = () => {
    const pool = allIds.filter((id) => id !== selected);
    onSelect(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <label className="flex-1 flex items-center gap-2 h-12 px-3 rounded-2xl bg-foreground/[0.08] border border-foreground/20 focus-within:border-gold">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="opacity-75 shrink-0">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <span className="sr-only">Search topics</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics"
            className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:text-foreground/50"
          />
        </label>
        <button
          type="button"
          onClick={surprise}
          disabled={disabled}
          className="flex items-center gap-1.5 h-12 px-3.5 rounded-2xl bg-gold text-background font-bold text-sm disabled:opacity-50"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d={ICONS.mix_it_up} />
          </svg>
          Surprise me
        </button>
      </div>

      {visible.length === 0 && (
        <p className="text-center text-foreground/70 text-sm py-6">No topics match &ldquo;{query}&rdquo;.</p>
      )}

      {visible.map((channel) => (
        <section key={channel.id} className="flex flex-col gap-2.5" aria-labelledby={`ch-${channel.id}`}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 id={`ch-${channel.id}`} className="font-display text-base" style={{ color: channel.color }}>
              {channel.name}
            </h3>
            <span className="text-xs text-foreground/70">{channel.subtitle}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {channel.genres.map((id) => {
              const g = getGenre(id);
              if (!g) return null;
              const isSelected = selected === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  disabled={disabled}
                  aria-pressed={isSelected}
                  className={`channel-tile disabled:opacity-60 ${isSelected ? 'selected' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: channel.color }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#241037" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d={ICONS[id]} />
                    </svg>
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="text-sm font-bold leading-tight">{g.name}</span>
                    <span className="text-[11px] leading-snug text-foreground/70 line-clamp-2">{g.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
