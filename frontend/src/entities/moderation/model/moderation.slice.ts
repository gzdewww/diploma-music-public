import { createSlice } from '@reduxjs/toolkit';
import type { ModerationState } from '@/entities/moderation/model/moderation.types';

const initialState: ModerationState = {
  reports: [],
  actionHistory: [],
};

export const moderationSlice = createSlice({
  name: 'moderation',
  initialState,
  reducers: {},
});
