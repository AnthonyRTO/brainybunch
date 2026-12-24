import { GENRES, Genre, GenreOption } from '@/types/game';

// Concept A "Prime Time": topics are grouped into TV-style channels.
export interface Channel {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  genres: Genre[];
}

// Holiday Specials is pinned to the top from November through January.
export function isHolidaySeason(date = new Date()): boolean {
  const m = date.getMonth();
  return m === 10 || m === 11 || m === 0;
}

export function getChannels(date = new Date()): Channel[] {
  const holiday = isHolidaySeason(date);
  const channels: Channel[] = [
    {
      id: 'jukebox',
      name: 'Throwback Jukebox',
      subtitle: 'Music through the decades',
      color: '#F6B532',
      genres: ['eighties_music', 'nineties_music', 'two_thousands_music'],
    },
    {
      id: 'screen',
      name: 'Screen Time',
      subtitle: 'Movies + TV',
      color: '#F0718C',
      genres: [
        ...(holiday ? [] : (['holiday_movies'] as Genre[])),
        'classic_movies',
        'disney_movies',
        'tv_shows',
        'family_sitcoms',
        'reality_tv',
        'cartoons',
      ],
    },
    {
      id: 'passport',
      name: 'Passport',
      subtitle: 'Around the world',
      color: '#2BA89A',
      genres: ['travel_hotspots', 'world_geography'],
    },
    {
      id: 'gameday',
      name: 'Game Day',
      subtitle: 'Sports + gaming',
      color: '#8DBF5E',
      genres: ['world_cup_soccer', 'sports_legends', 'video_games'],
    },
    {
      id: 'grabbag',
      name: 'Grab Bag',
      subtitle: 'A little of everything',
      color: '#B59BE3',
      genres: ['mix_it_up', 'food_drinks', 'teen_slang', 'greek_mythology'],
    },
  ];
  if (holiday) {
    channels.unshift({
      id: 'holiday',
      name: 'Holiday Specials',
      subtitle: 'This season only',
      color: '#F26B2A',
      genres: ['holiday_movies'],
    });
  }
  return channels;
}

export function getGenre(id: Genre | string | null | undefined): GenreOption | undefined {
  return GENRES.find((g) => g.id === id);
}
