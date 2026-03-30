import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { EngagementState } from '@/entities/engagement/model/engagement.types';

const initialState: EngagementState = {
  likedTrackIds: [],
  favoriteTrackIds: [],
  viewCounts: {},
};

const toggleInList = (items: string[], id: string) =>
  items.includes(id) ? items.filter((item) => item !== id) : [...items, id];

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
  },
});

export const { toggleLike, toggleFavorite, registerTrackView } = engagementSlice.actions;
