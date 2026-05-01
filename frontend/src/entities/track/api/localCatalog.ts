import type {
  CatalogTracksParams,
  CatalogTracksResponse,
  TrackLifecycleStatus,
  TrackSummary,
  TrackUploadPayload,
} from '@/entities/track/model/track.types';

const TEST_COVER_URLS = [
  'https://i.ytimg.com/vi/DbkF5rCNA74/hqdefault.jpg',
  'https://i.ytimg.com/vi/gv9y1HetPZM/hqdefault.jpg',
  'https://i.ytimg.com/vi/ayYh9FzRZFQ/hqdefault.jpg',
  'https://i.ytimg.com/vi/Bd5rnPl2DUA/hqdefault.jpg',
  'https://i.ytimg.com/vi/jUyBYs5U9DM/hqdefault.jpg',
  'https://i.ytimg.com/vi/1IrCFAgbJ-U/hqdefault.jpg',
  'https://i.ytimg.com/vi/xxdS6hwjkAc/hqdefault.jpg',
  'https://i.ytimg.com/vi/o1L5kZZfA-0/hqdefault.jpg',
  'https://i.ytimg.com/vi/1jTpLxWPLiE/hqdefault.jpg',
  'https://i.ytimg.com/vi/I0zJ3bysvlU/hqdefault.jpg',
  'https://i.ytimg.com/vi/wtp2tTnEtUQ/hqdefault.jpg',
  'https://i.ytimg.com/vi/HVhurEviJUw/hqdefault.jpg',
  'https://i.ytimg.com/vi/GNxq9lfzY6w/hqdefault.jpg',
  'https://i.ytimg.com/vi/SPekkGGkZms/hqdefault.jpg',
  'https://i.ytimg.com/vi/LmaQ50MkmLA/hqdefault.jpg',
  'https://i.ytimg.com/vi/YyWkhziHjC8/hqdefault.jpg',
  'https://i.ytimg.com/vi/DfBTsbmERNE/hqdefault.jpg',
  'https://i.ytimg.com/vi/beDKy9clYKY/hqdefault.jpg',
  'https://i.ytimg.com/vi/FFgFE1MNdaA/hqdefault.jpg',
  'https://i.ytimg.com/vi/KPvINncD1i4/hqdefault.jpg',
  'https://i.ytimg.com/vi/juCw9VvC4vM/hqdefault.jpg',
  'https://i.ytimg.com/vi/zgZY4qstmP4/hqdefault.jpg',
  'https://i.ytimg.com/vi/cbJDFCoUkHo/hqdefault.jpg',
  'https://i.ytimg.com/vi/HU7dhJbkpKA/hqdefault.jpg',
  'https://i.ytimg.com/vi/nrpV7LHvMsg/hqdefault.jpg',
  'https://i.ytimg.com/vi/Qr6zT3J12Ok/hqdefault.jpg',
  'https://i.ytimg.com/vi/0Q6glvNNFuE/hqdefault.jpg',
  'https://i.ytimg.com/vi/gRzjewc09kk/hqdefault.jpg',
  'https://i.ytimg.com/vi/cAdiWtRaWd8/hqdefault.jpg',
  'https://i.ytimg.com/vi/8j86uzJlvHg/hqdefault.jpg',
] as const;

type BaseLocalTrack = Omit<TrackSummary, 'lifecycleStatus' | 'isPublished'>;

const baseLocalTracks: BaseLocalTrack[] = [
  {
    id: 'trk-101',
    title: 'YEAT x DON TOLIVER OCTANE TYPE BEAT 2026 BODIES',
    producerDisplayName: 'guest.session',
    album: 'Singles 2026',
    coverUrl: '/covers/album-singles.svg',
    genres: ['Trap'],
    bpm: 78,
    key: 'Am',
    tags: ['album-singles', 'local-audio', 'playback-test', 'night'],
    previewUrl: '/audio/tracks/track-001.mp3',
    prices: { basic: 22, premium: 60, exclusive: 318 },
    likes: 24,
    isArchived: false,
    createdAt: '2025-11-01T16:00:00.000Z',
  },
  {
    id: 'trk-102',
    title: 'sadisfaction',
    producerDisplayName: 'королевский XVII',
    album: 'Singles 2026',
    coverUrl: '/covers/album-singles.svg',
    genres: ['Phonk'],
    bpm: 87,
    key: 'F#m',
    tags: ['album-singles', 'local-audio', 'playback-test', 'gritty'],
    previewUrl: '/audio/tracks/track-002.mp3',
    prices: { basic: 26, premium: 68, exclusive: 354 },
    likes: 37,
    isArchived: false,
    createdAt: '2025-11-02T16:00:00.000Z',
  },
  {
    id: 'trk-103',
    title: 'when the gardens bloomed',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Drill'],
    bpm: 96,
    key: 'Dm',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'melodic', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-003.mp3',
    prices: { basic: 30, premium: 76, exclusive: 390 },
    likes: 50,
    isArchived: false,
    createdAt: '2025-11-03T16:00:00.000Z',
  },
  {
    id: 'trk-104',
    title: 'МУЖЫЦКИЙ НЬЮДЖАЗ🎷😎',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Cloud Rap'],
    bpm: 105,
    key: 'Gm',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'dark', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-004.mp3',
    prices: { basic: 34, premium: 84, exclusive: 426 },
    likes: 63,
    isArchived: false,
    createdAt: '2025-11-04T16:00:00.000Z',
  },
  {
    id: 'trk-105',
    title: 'мужыцкий опиум',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Lo-Fi'],
    bpm: 94,
    key: 'C#m',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'hype', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-005.mp3',
    prices: { basic: 38, premium: 92, exclusive: 462 },
    likes: 76,
    isArchived: false,
    createdAt: '2025-11-05T16:00:00.000Z',
  },
  {
    id: 'trk-106',
    title: 'sessiya((',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Hyperpop'],
    bpm: 123,
    key: 'Bm',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'chill', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-006.mp3',
    prices: { basic: 42, premium: 100, exclusive: 498 },
    likes: 89,
    isArchived: false,
    createdAt: '2025-11-06T16:00:00.000Z',
  },
  {
    id: 'trk-107',
    title: 'та самая битася',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Jersey Club'],
    bpm: 132,
    key: 'Em',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'street', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-007.mp3',
    prices: { basic: 46, premium: 108, exclusive: 534 },
    likes: 102,
    isArchived: false,
    createdAt: '2025-11-07T16:00:00.000Z',
  },
  {
    id: 'trk-108',
    title: 'shine',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['House'],
    bpm: 124,
    key: 'A#m',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'deep', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-008.mp3',
    prices: { basic: 50, premium: 116, exclusive: 570 },
    likes: 115,
    isArchived: false,
    createdAt: '2025-11-08T16:00:00.000Z',
  },
  {
    id: 'trk-109',
    title: 'splinter',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Trap'],
    bpm: 150,
    key: 'Fm',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'night', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-009.mp3',
    prices: { basic: 22, premium: 60, exclusive: 318 },
    likes: 128,
    isArchived: false,
    createdAt: '2025-11-09T16:00:00.000Z',
  },
  {
    id: 'trk-110',
    title: 'whereareyou',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Phonk'],
    bpm: 159,
    key: 'D#m',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'gritty', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-010.mp3',
    prices: { basic: 26, premium: 68, exclusive: 354 },
    likes: 141,
    isArchived: false,
    createdAt: '2025-11-10T16:00:00.000Z',
  },
  {
    id: 'trk-111',
    title: 'мужыцкий бит для репа',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Drill'],
    bpm: 168,
    key: 'Am',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'melodic', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-011.mp3',
    prices: { basic: 30, premium: 76, exclusive: 390 },
    likes: 154,
    isArchived: false,
    createdAt: '2025-11-11T16:00:00.000Z',
  },
  {
    id: 'trk-112',
    title: 'мужыцкий бит для репа 2',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. I',
    coverUrl: '/covers/album-vol-1.svg',
    genres: ['Cloud Rap'],
    bpm: 85,
    key: 'F#m',
    tags: ['album-vol-1', 'local-audio', 'playback-test', 'dark', 'playlist-set-1'],
    previewUrl: '/audio/tracks/track-012.mp3',
    prices: { basic: 34, premium: 84, exclusive: 426 },
    likes: 167,
    isArchived: false,
    createdAt: '2025-11-12T16:00:00.000Z',
  },
  {
    id: 'trk-113',
    title: 'peresdachi(',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Lo-Fi'],
    bpm: 86,
    key: 'Dm',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'hype', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-013.mp3',
    prices: { basic: 38, premium: 92, exclusive: 462 },
    likes: 180,
    isArchived: false,
    createdAt: '2025-11-13T16:00:00.000Z',
  },
  {
    id: 'trk-114',
    title: 'позови меня с собой',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Hyperpop'],
    bpm: 103,
    key: 'Gm',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'chill', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-014.mp3',
    prices: { basic: 42, premium: 100, exclusive: 498 },
    likes: 193,
    isArchived: false,
    createdAt: '2025-11-14T16:00:00.000Z',
  },
  {
    id: 'trk-115',
    title: 'Ikari',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Jersey Club'],
    bpm: 112,
    key: 'C#m',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'street', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-015.mp3',
    prices: { basic: 46, premium: 108, exclusive: 534 },
    likes: 26,
    isArchived: false,
    createdAt: '2025-11-15T16:00:00.000Z',
  },
  {
    id: 'trk-116',
    title: 'Веду себя на хате',
    producerDisplayName: 'ШЫКАЛАТ',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['House'],
    bpm: 120,
    key: 'Bm',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'deep', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-016.mp3',
    prices: { basic: 50, premium: 116, exclusive: 570 },
    likes: 39,
    isArchived: false,
    createdAt: '2025-11-16T16:00:00.000Z',
  },
  {
    id: 'trk-117',
    title: 'ВЕДУ СЕБЯ НА ХАТЕ [instrumental]',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Trap'],
    bpm: 130,
    key: 'Em',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'night', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-017.mp3',
    prices: { basic: 22, premium: 60, exclusive: 318 },
    likes: 52,
    isArchived: false,
    createdAt: '2025-11-17T16:00:00.000Z',
  },
  {
    id: 'trk-118',
    title: 'nahome',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Phonk'],
    bpm: 139,
    key: 'A#m',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'gritty', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-018.mp3',
    prices: { basic: 26, premium: 68, exclusive: 354 },
    likes: 65,
    isArchived: false,
    createdAt: '2025-11-18T16:00:00.000Z',
  },
  {
    id: 'trk-119',
    title: 'мужыцкий фонк',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Drill'],
    bpm: 148,
    key: 'Fm',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'melodic', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-019.mp3',
    prices: { basic: 30, premium: 76, exclusive: 390 },
    likes: 78,
    isArchived: false,
    createdAt: '2025-11-19T16:00:00.000Z',
  },
  {
    id: 'trk-120',
    title: 'ohmylord',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Cloud Rap'],
    bpm: 157,
    key: 'D#m',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'dark', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-020.mp3',
    prices: { basic: 34, premium: 84, exclusive: 426 },
    likes: 91,
    isArchived: false,
    createdAt: '2025-11-20T16:00:00.000Z',
  },
  {
    id: 'trk-121',
    title: 'навалили а потом пропили дверь',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Lo-Fi'],
    bpm: 94,
    key: 'Am',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'hype', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-021.mp3',
    prices: { basic: 38, premium: 92, exclusive: 462 },
    likes: 104,
    isArchived: false,
    createdAt: '2025-11-21T16:00:00.000Z',
  },
  {
    id: 'trk-122',
    title: 'loaded',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. II',
    coverUrl: '/covers/album-vol-2.svg',
    genres: ['Hyperpop'],
    bpm: 83,
    key: 'F#m',
    tags: ['album-vol-2', 'local-audio', 'playback-test', 'chill', 'playlist-set-2'],
    previewUrl: '/audio/tracks/track-022.mp3',
    prices: { basic: 42, premium: 100, exclusive: 498 },
    likes: 117,
    isArchived: false,
    createdAt: '2025-11-22T16:00:00.000Z',
  },
  {
    id: 'trk-123',
    title: 'drip',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Jersey Club'],
    bpm: 92,
    key: 'Dm',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'street', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-023.mp3',
    prices: { basic: 46, premium: 108, exclusive: 534 },
    likes: 130,
    isArchived: false,
    createdAt: '2025-11-23T16:00:00.000Z',
  },
  {
    id: 'trk-124',
    title: 'СДАЛ ФИЗИКУ аааААААА',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['House'],
    bpm: 126,
    key: 'Gm',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'deep', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-024.mp3',
    prices: { basic: 50, premium: 116, exclusive: 570 },
    likes: 143,
    isArchived: false,
    createdAt: '2025-11-24T16:00:00.000Z',
  },
  {
    id: 'trk-125',
    title: 'gctypebeat172',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Trap'],
    bpm: 110,
    key: 'C#m',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'night', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-025.mp3',
    prices: { basic: 22, premium: 60, exclusive: 318 },
    likes: 156,
    isArchived: false,
    createdAt: '2025-11-25T16:00:00.000Z',
  },
  {
    id: 'trk-126',
    title: 'eralaw',
    producerDisplayName: 'andr. x gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Phonk'],
    bpm: 119,
    key: 'Bm',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'gritty', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-026.mp3',
    prices: { basic: 26, premium: 68, exclusive: 354 },
    likes: 169,
    isArchived: false,
    createdAt: '2025-11-26T16:00:00.000Z',
  },
  {
    id: 'trk-127',
    title: 'saturn',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Drill'],
    bpm: 128,
    key: 'Em',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'melodic', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-027.mp3',
    prices: { basic: 30, premium: 76, exclusive: 390 },
    likes: 182,
    isArchived: false,
    createdAt: '2025-11-27T16:00:00.000Z',
  },
  {
    id: 'trk-128',
    title: 'serenity',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Cloud Rap'],
    bpm: 137,
    key: 'A#m',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'dark', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-028.mp3',
    prices: { basic: 34, premium: 84, exclusive: 426 },
    likes: 195,
    isArchived: false,
    createdAt: '2025-11-28T16:00:00.000Z',
  },
  {
    id: 'trk-129',
    title: 'modpokazfixed',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Lo-Fi'],
    bpm: 86,
    key: 'Fm',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'hype', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-029.mp3',
    prices: { basic: 38, premium: 92, exclusive: 462 },
    likes: 28,
    isArchived: false,
    createdAt: '2025-11-29T16:00:00.000Z',
  },
  {
    id: 'trk-130',
    title: 'cdal mcc ebu4ee',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Hyperpop'],
    bpm: 155,
    key: 'D#m',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'chill', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-030.mp3',
    prices: { basic: 42, premium: 100, exclusive: 498 },
    likes: 41,
    isArchived: false,
    createdAt: '2025-11-30T16:00:00.000Z',
  },
  {
    id: 'trk-131',
    title: 'france',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['Jersey Club'],
    bpm: 164,
    key: 'Am',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'street', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-031.mp3',
    prices: { basic: 46, premium: 108, exclusive: 534 },
    likes: 54,
    isArchived: false,
    createdAt: '2025-12-01T16:00:00.000Z',
  },
  {
    id: 'trk-132',
    title: 'afterparty',
    producerDisplayName: 'gzdeww',
    album: 'Жоско Чувствует Vol. III',
    coverUrl: '/covers/album-vol-3.svg',
    genres: ['House'],
    bpm: 122,
    key: 'F#m',
    tags: ['album-vol-3', 'local-audio', 'playback-test', 'deep', 'playlist-set-3'],
    previewUrl: '/audio/tracks/track-032.mp3',
    prices: { basic: 50, premium: 116, exclusive: 570 },
    likes: 67,
    isArchived: false,
    createdAt: '2025-12-02T16:00:00.000Z',
  },
];

const withLifecycleDefaults = (track: BaseLocalTrack): TrackSummary => ({
  ...track,
  lifecycleStatus: track.isArchived ? 'ARCHIVED' : 'PUBLISHED',
  isPublished: !track.isArchived,
});

let localTracks: TrackSummary[] = baseLocalTracks.map((track, index) => {
  return withLifecycleDefaults({
    ...track,
    coverUrl: TEST_COVER_URLS[index % TEST_COVER_URLS.length],
  });
});

const localUploadedPreviewHashes = new Set<string>();

const sortTracks = (tracks: TrackSummary[], sort: CatalogTracksParams['sort']) => {
  const copy = [...tracks];

  switch (sort) {
    case 'popular':
      return copy.sort((a, b) => b.likes - a.likes);
    case 'price_asc':
      return copy.sort((a, b) => a.prices.basic - b.prices.basic);
    case 'price_desc':
      return copy.sort((a, b) => b.prices.basic - a.prices.basic);
    case 'period':
    case 'newest':
    default:
      return copy.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
};

export const getLocalCatalog = (
  params: CatalogTracksParams = {},
): CatalogTracksResponse => {
  const {
    page = 1,
    pageSize = 12,
    q = '',
    genre,
    sort = 'newest',
    periodDays,
    producerName,
    uploadedFrom,
    uploadedTo,
    bpmMin,
    bpmMax,
    keyQuery,
    priceMin,
    priceMax,
    includeUnpublished = false,
  } = params;

  const normalizedQ = q.trim().toLowerCase();
  const normalizedProducer = producerName?.trim().toLowerCase() ?? '';
  const normalizedKey = keyQuery?.trim().toLowerCase() ?? '';

  const uploadedFromBoundary = uploadedFrom ? new Date(uploadedFrom) : null;
  const uploadedToBoundary = uploadedTo ? new Date(uploadedTo) : null;

  if (uploadedFromBoundary) {
    uploadedFromBoundary.setHours(0, 0, 0, 0);
  }

  if (uploadedToBoundary) {
    uploadedToBoundary.setHours(23, 59, 59, 999);
  }

  const filtered = localTracks.filter((track) => {
    const haystack = `${track.title} ${track.producerDisplayName} ${track.album ?? ''} ${track.tags.join(' ')}`.toLowerCase();
    const createdAtTime = +new Date(track.createdAt);
    const basicPrice = track.prices.basic;

    const byText = normalizedQ.length === 0 || haystack.includes(normalizedQ);
    const byGenre = !genre || track.genres.includes(genre);
    const byProducer = !normalizedProducer || track.producerDisplayName.toLowerCase().includes(normalizedProducer);
    const byPublication = includeUnpublished || track.lifecycleStatus === 'PUBLISHED';
    const byBpmMin = typeof bpmMin !== 'number' || track.bpm >= bpmMin;
    const byBpmMax = typeof bpmMax !== 'number' || track.bpm <= bpmMax;
    const byKey = !normalizedKey || track.key.toLowerCase().includes(normalizedKey);
    const byPriceMin = typeof priceMin !== 'number' || basicPrice >= priceMin;
    const byPriceMax = typeof priceMax !== 'number' || basicPrice <= priceMax;
    const byUploadedFrom = !uploadedFromBoundary || createdAtTime >= +uploadedFromBoundary;
    const byUploadedTo = !uploadedToBoundary || createdAtTime <= +uploadedToBoundary;
    const byPeriod = typeof periodDays !== 'number' || createdAtTime >= Date.now() - periodDays * 24 * 60 * 60 * 1000;

    return (
      byText &&
      byGenre &&
      byProducer &&
      byPublication &&
      byBpmMin &&
      byBpmMax &&
      byKey &&
      byPriceMin &&
      byPriceMax &&
      byUploadedFrom &&
      byUploadedTo &&
      byPeriod
    );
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

const buildPreviewUrl = (previewFile: File) => {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(previewFile);
  }

  return '/audio/tracks/track-001.mp3';
};

const buildCoverUrl = (coverFile?: File) => {
  if (!coverFile) {
    return undefined;
  }

  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(coverFile);
  }

  return undefined;
};

export const createLocalTrackFromUpload = (
  payload: TrackUploadPayload,
  options: { producerDisplayName: string; publishNow: boolean; previewFileHash?: string },
): TrackSummary => {
  const lifecycleStatus: TrackLifecycleStatus = options.publishNow ? 'PUBLISHED' : 'DRAFT';
  const nowIso = new Date().toISOString();

  const nextTrack: TrackSummary = {
    id: 'trk-upload-' + Date.now(),
    title: payload.title,
    producerDisplayName: options.producerDisplayName,
    coverUrl: buildCoverUrl(payload.coverFile),
    genres: payload.genres,
    bpm: payload.bpm,
    key: payload.key,
    tags: payload.tags,
    previewUrl: buildPreviewUrl(payload.previewFile),
    prices: {
      basic: payload.basicPrice,
      premium: payload.premiumPrice,
      exclusive: payload.exclusivePrice,
    },
    likes: 0,
    lifecycleStatus,
    isPublished: lifecycleStatus === 'PUBLISHED',
    isArchived: false,
    createdAt: nowIso,
  };

  localTracks = [nextTrack, ...localTracks];
  if (options.previewFileHash) {
    localUploadedPreviewHashes.add(options.previewFileHash);
  }
  return nextTrack;
};

export const hasLocalUploadedPreviewHash = (previewFileHash: string) => {
  return localUploadedPreviewHashes.has(previewFileHash);
};

export const updateLocalTrackLifecycle = (
  trackId: string,
  lifecycleStatus: TrackLifecycleStatus,
): TrackSummary | undefined => {
  const index = localTracks.findIndex((track) => track.id === trackId);

  if (index < 0) {
    return undefined;
  }

  const current = localTracks[index];
  if (!current) {
    return undefined;
  }

  const next: TrackSummary = {
    ...current,
    lifecycleStatus,
    isPublished: lifecycleStatus === 'PUBLISHED',
    isArchived: lifecycleStatus === 'ARCHIVED',
  };

  localTracks = [
    ...localTracks.slice(0, index),
    next,
    ...localTracks.slice(index + 1),
  ];

  return next;
};
export const getLocalTrackById = (trackId: string): TrackSummary | undefined => {
  return localTracks.find((track) => track.id === trackId);
};










