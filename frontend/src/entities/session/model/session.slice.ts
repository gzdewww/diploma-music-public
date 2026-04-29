import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionState, SessionUser } from '@/entities/session/model/session.types';

const initialState: SessionState = {
  status: 'loading',
  user: null,
};

interface SessionProfilePatch {
  displayName?: string;
  avatarUrl?: string | null;
  isVerified?: boolean;
}

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    startSessionBootstrap: (state) => {
      state.status = 'loading';
      state.user = null;
    },
    setSession: (state, action: PayloadAction<SessionUser>) => {
      state.status = 'authenticated';
      state.user = action.payload;
    },
    clearSession: (state) => {
      state.status = 'anonymous';
      state.user = null;
    },
    updateTokenBalance: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.tokenBalance = Math.max(0, action.payload);
      }
    },
    changeTokenBalanceBy: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.tokenBalance = Math.max(0, state.user.tokenBalance + action.payload);
      }
    },
    updateSessionUserProfile: (state, action: PayloadAction<SessionProfilePatch>) => {
      if (!state.user) {
        return;
      }

      if (action.payload.displayName !== undefined) {
        state.user.displayName = action.payload.displayName;
      }

      if (action.payload.avatarUrl !== undefined) {
        state.user.avatarUrl = action.payload.avatarUrl;
      }

      if (action.payload.isVerified !== undefined) {
        state.user.isVerified = action.payload.isVerified;
      }
    },
  },
});

export const {
  startSessionBootstrap,
  setSession,
  clearSession,
  updateTokenBalance,
  changeTokenBalanceBy,
  updateSessionUserProfile,
} = sessionSlice.actions;
