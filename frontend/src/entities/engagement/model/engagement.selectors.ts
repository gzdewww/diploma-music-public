import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';
import type { TrackComment } from '@/entities/engagement/model/engagement.types';

export interface TrackCommentThread {
  comment: TrackComment;
  replies: TrackComment[];
}

const emptyTrackIds: string[] = [];
const emptyComments: TrackComment[] = [];

export const selectLikedTrackIds = (_state: RootState) => emptyTrackIds;
export const selectFavoriteTrackIds = (_state: RootState) => emptyTrackIds;
export const selectIsTrackLiked = (_trackId: string) => (_state: RootState) => false;
export const selectIsTrackFavorited = (_trackId: string) => (_state: RootState) => false;
export const selectTrackViewCount = (_trackId: string) => (_state: RootState) => 0;
export const selectTrackComments = (_trackId: string) => (_state: RootState) => emptyComments;
export const selectTrackCommentCount = (_trackId: string) => (_state: RootState) => 0;
export const selectTrackCommentThreads = (_trackId: string) =>
  createSelector([(_state: RootState) => emptyComments], () => [] as TrackCommentThread[]);
