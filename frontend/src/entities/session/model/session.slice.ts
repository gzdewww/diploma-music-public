import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionState, SessionUser } from '@/entities/session/model/session.types';

const initialState: SessionState = {
  status: 'anonymous',
  user: null,
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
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
        state.user.tokenBalance = action.payload;
      }
    },
  },
});

export const { setSession, clearSession, updateTokenBalance } = sessionSlice.actions;
