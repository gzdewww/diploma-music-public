export type CatalogSort = 'newest' | 'popular' | 'price_asc' | 'price_desc';

export interface TrackPriceTable {
  basic: number;
  premium: number;
  exclusive: number;
}

export interface TrackSummary {
  id: string;
  title: string;
  producerDisplayName: string;
  album?: string;
  coverUrl?: string;
  genres: string[];
  bpm: number;
  key: string;
  tags: string[];
  previewUrl: string;
  prices: TrackPriceTable;
  likes: number;
  isArchived: boolean;
  createdAt: string;
}

export interface CatalogTracksParams {
  page?: number;
  pageSize?: number;
  q?: string;
  genre?: string;
  sort?: CatalogSort;
}

export interface CatalogTracksResponse {
  items: TrackSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TrackUploadPayload {
  title: string;
  bpm: number;
  key: string;
  genres: string[];
  tags: string[];
  basicPrice: number;
  premiumPrice: number;
  exclusivePrice: number;
  previewFile: File;
  stemsArchive?: File;
}


