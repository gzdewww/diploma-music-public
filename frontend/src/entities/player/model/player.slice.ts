import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { TrackSummary } from '@/entities/track/model/track.types';

type PlayerStatus = 'idle' | 'playing' | 'paused';

interface PlayerState {
  queue: TrackSummary[];
  currentTrack: TrackSummary | null;
  status: PlayerStatus;
  progressSec: number;
  durationSec: number;
  volume: number;
}

const initialState: PlayerState = {
  queue: [],
  currentTrack: null,
  status: 'idle',
  progressSec: 0,
  durationSec: 0,
  volume: 0.7,
};

export const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    setQueue: (state, action: PayloadAction<TrackSummary[]>) => {
      state.queue = action.payload;
    },
    setCurrentTrack: (state, action: PayloadAction<TrackSummary | null>) => {
      state.currentTrack = action.payload;
      state.progressSec = 0;
      state.durationSec = 0;
      state.status = action.payload ? 'paused' : 'idle';
    },
    setStatus: (state, action: PayloadAction<PlayerStatus>) => {
      state.status = action.payload;
    },
    setProgressSec: (state, action: PayloadAction<number>) => {
      state.progressSec = action.payload;
    },
    setDurationSec: (state, action: PayloadAction<number>) => {
      state.durationSec = action.payload;
    },
    setVolume: (state, action: PayloadAction<number>) => {
      state.volume = action.payload;
    },
  },
});

export const {
  setQueue,
  setCurrentTrack,
  setStatus,
  setProgressSec,
  setDurationSec,
  setVolume,
} = playerSlice.actions;
