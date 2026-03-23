import type {
  CatalogTracksParams,
  CatalogTracksResponse,
  TrackSummary,
} from '@/entities/track/model/track.types';

const preview = 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8f5f13074.mp3?filename=ambient-piano-amp-strings-10711.mp3';

const mockTracks: TrackSummary[] = [
  {
    id: 'trk-101',
    title: 'Neon Alley Bounce',
    producerDisplayName: 'fortuunn5',
    genres: ['Trap'],
    bpm: 142,
    key: 'F#m',
    tags: ['hard', '808', 'night'],
    previewUrl: preview,
    prices: { basic: 35, premium: 80, exclusive: 420 },
    likes: 53,
    isArchived: false,
    createdAt: '2026-02-16T12:00:00.000Z',
  },
  {
    id: 'trk-102',
    title: 'Velvet House Keys',
    producerDisplayName: 'nora.loop',
    genres: ['House'],
    bpm: 124,
    key: 'Am',
    tags: ['club', 'piano', 'warm'],
    previewUrl: preview,
    prices: { basic: 30, premium: 70, exclusive: 370 },
    likes: 39,
    isArchived: false,
    createdAt: '2026-01-02T09:30:00.000Z',
  },
  {
    id: 'trk-103',
    title: 'Lo-Fi Rain Sketch',
    producerDisplayName: 'mellow.byte',
    genres: ['Lo-Fi'],
    bpm: 86,
    key: 'Dm',
    tags: ['chill', 'vinyl', 'rain'],
    previewUrl: preview,
    prices: { basic: 22, premium: 49, exclusive: 240 },
    likes: 71,
    isArchived: false,
    createdAt: '2025-12-19T17:20:00.000Z',
  },
];

const sortTracks = (tracks: TrackSummary[], sort: CatalogTracksParams['sort']) => {
  const copy = [...tracks];

  switch (sort) {
    case 'popular':
      return copy.sort((a, b) => b.likes - a.likes);
    case 'price_asc':
      return copy.sort((a, b) => a.prices.basic - b.prices.basic);
    case 'price_desc':
      return copy.sort((a, b) => b.prices.basic - a.prices.basic);
    case 'newest':
    default:
      return copy.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
};

export const getMockCatalog = (
  params: CatalogTracksParams = {},
): CatalogTracksResponse => {
  const {
    page = 1,
    pageSize = 12,
    q = '',
    genre,
    sort = 'newest',
  } = params;

  const normalizedQ = q.trim().toLowerCase();

  const filtered = mockTracks.filter((track) => {
    const byText =
      normalizedQ.length === 0 || track.title.toLowerCase().includes(normalizedQ);
    const byGenre = !genre || track.genres.includes(genre);
    return byText && byGenre;
  });

  const sorted = sortTracks(filtered, sort);
  const from = (page - 1) * pageSize;
  const items = sorted.slice(from, from + pageSize);

  return {
    items,
    page,
    pageSize,
    total: sorted.length,
  };
};

export const getMockTrackById = (trackId: string): TrackSummary | undefined => {
  return mockTracks.find((track) => track.id === trackId);
};
