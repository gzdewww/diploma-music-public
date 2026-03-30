import type { RootState } from '@/app/providers/store/store';

export const selectLikedTrackIds = (state: RootState) => state.engagement.likedTrackIds;
export const selectFavoriteTrackIds = (state: RootState) => state.engagement.favoriteTrackIds;

export const selectIsTrackLiked = (trackId: string) => (state: RootState) =>
  state.engagement.likedTrackIds.includes(trackId);

export const selectIsTrackFavorited = (trackId: string) => (state: RootState) =>
  state.engagement.favoriteTrackIds.includes(trackId);

export const selectTrackViewCount = (trackId: string) => (state: RootState) =>
  state.engagement.viewCounts[trackId] ?? 0;
