import { createSlice } from '@reduxjs/toolkit';
import type { EngagementState } from '@/entities/engagement/model/engagement.types';

const initialState: EngagementState = {};

export const engagementSlice = createSlice({
  name: 'engagement',
  initialState,
  reducers: {},
});
