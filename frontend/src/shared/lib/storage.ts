import type { CartState } from '@/entities/cart/model/cart.types';
import type { EngagementState } from '@/entities/engagement/model/engagement.types';
import type { OrderState } from '@/entities/order/model/order.types';
import type { SessionState } from '@/entities/session/model/session.types';
import type { SubscriptionState } from '@/entities/subscription/model/subscription.types';

const STORAGE_KEY = 'diploma_music_frontend_state';

interface PersistedState {
  session: SessionState;
  cart: CartState;
  engagement: EngagementState;
  orders: OrderState;
  subscriptions: SubscriptionState;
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
    // ignore quota and serialization errors
  }
};
