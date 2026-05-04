export type CatalogSort = 'newest' | 'popular' | 'price_asc' | 'price_desc' | 'period';
export type TrackLifecycleStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export interface TrackPriceTable {
  basic: number;
  premium: number;
  exclusive: number;
}

export interface TrackSummary {
  id: string;
  title: string;
  producerDisplayName: string;
  producerId?: string;
  album?: string;
  coverUrl?: string;
  genres: string[];
  bpm: number;
  key: string;
  tags: string[];
  previewUrl: string;
  prices: TrackPriceTable;
  likes: number;
  isExclusiveSold: boolean;
  lifecycleStatus: TrackLifecycleStatus;
  isPublished: boolean;
  isArchived: boolean;
  createdAt: string;
}

export interface CatalogTracksParams {
  page?: number;
  pageSize?: number;
  q?: string;
  genre?: string;
  sort?: CatalogSort;
  periodDays?: number;
  producerName?: string;
  uploadedFrom?: string;
  uploadedTo?: string;
  bpmMin?: number;
  bpmMax?: number;
  keyQuery?: string;
  priceMin?: number;
  priceMax?: number;
  includeUnpublished?: boolean;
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
  publishNow?: boolean;
  previewFile: File;
  coverFile?: File;
  stemsArchive?: File;
}
