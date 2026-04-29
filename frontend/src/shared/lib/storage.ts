import type { CartState } from '@/entities/cart/model/cart.types';
import type { EngagementState } from '@/entities/engagement/model/engagement.types';
import type { MessagingState } from '@/entities/message/model/message.types';
import type { ModerationState } from '@/entities/moderation/model/moderation.types';
import type { NotificationsState } from '@/entities/notification/model/notification.types';
import type { OrderState } from '@/entities/order/model/order.types';
import type { PlayerState } from '@/entities/player/model/player.slice';
import type { SubscriptionState } from '@/entities/subscription/model/subscription.types';
import type { UserProfilesState } from '@/entities/user/model/userProfile.types';

const STORAGE_KEY = 'diploma_music_frontend_state';

interface PersistedState {
  cart: CartState;
  player: Pick<PlayerState, 'volume'>;
  engagement: EngagementState;
  messaging: MessagingState;
  moderation: ModerationState;
  notifications: NotificationsState;
  orders: OrderState;
  subscriptions: SubscriptionState;
  userProfiles: UserProfilesState;
}

export const loadState = (): Partial<PersistedState> | undefined => {
  try {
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

    if ('session' in parsed) {
      delete (parsed as Partial<PersistedState> & { session?: unknown }).session;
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
