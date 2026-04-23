import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AmbientPalette {
  accentRgb: [number, number, number];
  softRgb: [number, number, number];
}

interface AmbientTrackState extends AmbientPalette {
  isPlaying: boolean;
}

interface AmbientState {
  track: AmbientTrackState | null;
}

const initialState: AmbientState = {
  track: null,
};

export const ambientSlice = createSlice({
  name: 'ambient',
  initialState,
  reducers: {
    setTrackAmbient: (state, action: PayloadAction<AmbientTrackState>) => {
      state.track = action.payload;
    },
    clearTrackAmbient: (state) => {
      state.track = null;
    },
  },
});

export const { setTrackAmbient, clearTrackAmbient } = ambientSlice.actions;
