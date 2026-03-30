export interface EngagementState {
  likedTrackIds: string[];
  favoriteTrackIds: string[];
  viewCounts: Record<string, number>;
}
