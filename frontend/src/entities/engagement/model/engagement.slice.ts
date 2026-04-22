import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  EngagementState,
  TrackComment,
  TrackCommentAuthor,
} from '@/entities/engagement/model/engagement.types';

interface CreateTrackCommentPayload {
  trackId: string;
  content: string;
  parentId?: string | null;
  author: TrackCommentAuthor;
  isProducerReply?: boolean;
}

const initialState: EngagementState = {
  likedTrackIds: [],
  favoriteTrackIds: [],
  viewCounts: {},
  trackCommentsByTrackId: {},
};

const toggleInList = (items: string[], id: string) =>
  items.includes(id) ? items.filter((item) => item !== id) : [...items, id];

const buildTrackComment = (payload: CreateTrackCommentPayload): TrackComment => {
  const now = new Date().toISOString();

  return {
    id: `comment-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`,
    trackId: payload.trackId,
    parentId: payload.parentId ?? null,
    author: payload.author,
    content: payload.content.trim(),
    createdAt: now,
    updatedAt: now,
    isProducerReply: Boolean(payload.isProducerReply),
  };
};

export const engagementSlice = createSlice({
  name: 'engagement',
  initialState,
  reducers: {
    toggleLike: (state, action: PayloadAction<string>) => {
      state.likedTrackIds = toggleInList(state.likedTrackIds, action.payload);
    },
    toggleFavorite: (state, action: PayloadAction<string>) => {
      state.favoriteTrackIds = toggleInList(state.favoriteTrackIds, action.payload);
    },
    registerTrackView: (state, action: PayloadAction<string>) => {
      const trackId = action.payload;
      const nextValue = (state.viewCounts[trackId] ?? 0) + 1;
      state.viewCounts[trackId] = nextValue;
    },
    createTrackComment: (state, action: PayloadAction<CreateTrackCommentPayload>) => {
      const content = action.payload.content.trim();

      if (!action.payload.trackId || !content) {
        return;
      }

      const nextComment = buildTrackComment({
        ...action.payload,
        content,
      });

      const existing = state.trackCommentsByTrackId[action.payload.trackId] ?? [];
      state.trackCommentsByTrackId[action.payload.trackId] = [...existing, nextComment];
    },
  },
});

export const {
  toggleLike,
  toggleFavorite,
  registerTrackView,
  createTrackComment,
} = engagementSlice.actions;
