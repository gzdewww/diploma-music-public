import type { RootState } from '@/app/providers/store/store';

export const selectPlayerState = (state: RootState) => state.player;
export const selectPlayerCurrentTrack = (state: RootState) => state.player.currentTrack;
export const selectPlayerQueue = (state: RootState) => state.player.queue;
export const selectPlayerStatus = (state: RootState) => state.player.status;
export const selectPlayerShuffleEnabled = (state: RootState) => state.player.isShuffleEnabled;
export const selectPlayerRepeatMode = (state: RootState) => state.player.repeatMode;
