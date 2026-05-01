import type { PlayerState } from '@/entities/player/model/player.slice';

const STORAGE_KEY = 'diploma_music_frontend_state_v2';
const LEGACY_STORAGE_KEYS = ['diploma_music_frontend_state'];

interface PersistedState {
  player: Pick<PlayerState, 'volume'>;
}

export const loadState = (): Partial<PersistedState> | undefined => {
  try {
    LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));

    const serialized = localStorage.getItem(STORAGE_KEY);

    if (!serialized) {
      return undefined;
    }

    const parsed = JSON.parse(serialized) as Partial<PersistedState>;

    if (parsed.player) {
      const volume = Number(parsed.player.volume);
      parsed.player = {
        volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.7,
      };
    }

    return parsed;
  } catch {
    return undefined;
  }
};

export const saveState = (state: PersistedState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota and serialization errors
  }
};
