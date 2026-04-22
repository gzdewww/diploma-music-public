import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';
import type { TrackComment } from '@/entities/engagement/model/engagement.types';

export interface TrackCommentThread {
  comment: TrackComment;
  replies: TrackComment[];
}

export const selectLikedTrackIds = (state: RootState) => state.engagement.likedTrackIds;
export const selectFavoriteTrackIds = (state: RootState) => state.engagement.favoriteTrackIds;

export const selectIsTrackLiked = (trackId: string) => (state: RootState) =>
  state.engagement.likedTrackIds.includes(trackId);

export const selectIsTrackFavorited = (trackId: string) => (state: RootState) =>
  state.engagement.favoriteTrackIds.includes(trackId);

export const selectTrackViewCount = (trackId: string) => (state: RootState) =>
  state.engagement.viewCounts[trackId] ?? 0;

export const selectTrackComments = (trackId: string) => (state: RootState) =>
  state.engagement.trackCommentsByTrackId[trackId] ?? [];

export const selectTrackCommentCount = (trackId: string) => (state: RootState) =>
  (state.engagement.trackCommentsByTrackId[trackId] ?? []).length;

const sortByCreatedAsc = (comments: TrackComment[]) => {
  return [...comments].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
};

const sortByCreatedDesc = (comments: TrackComment[]) => {
  return [...comments].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
};

export const selectTrackCommentThreads = (trackId: string) =>
  createSelector([(state: RootState) => state.engagement.trackCommentsByTrackId[trackId] ?? []], (allComments) => {
    if (allComments.length === 0) {
      return [] as TrackCommentThread[];
    }

    const roots = sortByCreatedDesc(allComments.filter((comment) => !comment.parentId));
    const repliesByParentId = new Map<string, TrackComment[]>();

    sortByCreatedAsc(allComments.filter((comment) => Boolean(comment.parentId))).forEach((reply) => {
      const parentId = reply.parentId as string;
      const list = repliesByParentId.get(parentId) ?? [];
      list.push(reply);
      repliesByParentId.set(parentId, list);
    });

    return roots.map((comment) => ({
      comment,
      replies: repliesByParentId.get(comment.id) ?? [],
    }));
  });
