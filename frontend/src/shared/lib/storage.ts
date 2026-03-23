import type { CartState } from '@/entities/cart/model/cart.types';
import type { SessionState } from '@/entities/session/model/session.types';

const STORAGE_KEY = 'diploma_music_frontend_state';

interface PersistedState {
  session: SessionState;
  cart: CartState;
}

export const loadState = (): Partial<PersistedState> | undefined => {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);

    if (!serialized) {
      return undefined;
    }

    return JSON.parse(serialized) as PersistedState;
  } catch {
    return undefined;
  }
};

export const saveState = (state: PersistedState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota and serialization errors in scaffold mode
  }
};
