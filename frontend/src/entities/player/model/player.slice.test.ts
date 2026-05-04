import { describe, expect, it } from 'vitest';
import {
  cycleRepeatMode,
  playerSlice,
  setCurrentTrack,
  setVolume,
  toggleShuffle,
} from '@/entities/player/model/player.slice';

const sampleTrack = {
  id: 'trk-1',
  title: 'Sample Track',
  producerDisplayName: 'producer.one',
  coverUrl: '',
  genres: ['Trap'],
  bpm: 120,
  key: 'Am',
  tags: ['sample'],
  previewUrl: '/audio/sample.mp3',
  prices: { basic: 10, premium: 20, exclusive: 30 },
  likes: 0,
  isExclusiveSold: false,
  lifecycleStatus: 'PUBLISHED' as const,
  isPublished: true,
  isArchived: false,
  createdAt: '2026-04-04T00:00:00.000Z',
};

describe('player slice basics', () => {
  it('resets progress and sets paused status when current track changes', () => {
    const withProgress = {
      ...playerSlice.getInitialState(),
      progressSec: 48,
      durationSec: 180,
      status: 'playing' as const,
    };

    const next = playerSlice.reducer(withProgress, setCurrentTrack(sampleTrack));

    expect(next.currentTrack?.id).toBe(sampleTrack.id);
    expect(next.progressSec).toBe(0);
    expect(next.durationSec).toBe(0);
    expect(next.status).toBe('paused');
  });

  it('clamps volume in range [0..1]', () => {
    const above = playerSlice.reducer(playerSlice.getInitialState(), setVolume(2));
    const below = playerSlice.reducer(playerSlice.getInitialState(), setVolume(-5));

    expect(above.volume).toBe(1);
    expect(below.volume).toBe(0);
  });

  it('toggles shuffle and cycles repeat mode in expected order', () => {
    const shuffleEnabled = playerSlice.reducer(playerSlice.getInitialState(), toggleShuffle());
    expect(shuffleEnabled.isShuffleEnabled).toBe(true);

    const repeatAll = playerSlice.reducer(playerSlice.getInitialState(), cycleRepeatMode());
    const repeatOne = playerSlice.reducer(repeatAll, cycleRepeatMode());
    const repeatOff = playerSlice.reducer(repeatOne, cycleRepeatMode());

    expect(repeatAll.repeatMode).toBe('all');
    expect(repeatOne.repeatMode).toBe('one');
    expect(repeatOff.repeatMode).toBe('off');
  });
});
