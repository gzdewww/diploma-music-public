import type { RootState } from '@/app/providers/store/store';

export const selectAmbientTrack = (state: RootState) => state.ambient.track;
