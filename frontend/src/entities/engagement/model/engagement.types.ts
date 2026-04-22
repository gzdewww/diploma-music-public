import type { AppRole } from '@/entities/session/model/session.types';

export interface TrackCommentAuthor {
  userId: string;
  displayName: string;
  role: AppRole | 'GUEST';
  avatarUrl?: string | null;
}

export interface TrackComment {
  id: string;
  trackId: string;
  parentId: string | null;
  author: TrackCommentAuthor;
  content: string;
  createdAt: string;
  updatedAt: string;
  isProducerReply: boolean;
}

export interface EngagementState {
  likedTrackIds: string[];
  favoriteTrackIds: string[];
  viewCounts: Record<string, number>;
  trackCommentsByTrackId: Record<string, TrackComment[]>;
}
