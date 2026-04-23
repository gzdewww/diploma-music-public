import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { cartSlice } from '@/entities/cart/model/cart.slice';
import { engagementSlice } from '@/entities/engagement/model/engagement.slice';
import { messageSlice } from '@/entities/message/model/message.slice';
import { moderationSlice } from '@/entities/moderation/model/moderation.slice';
import { notificationSlice } from '@/entities/notification/model/notification.slice';
import { orderSlice } from '@/entities/order/model/order.slice';
import { playerSlice } from '@/entities/player/model/player.slice';
import { sessionSlice } from '@/entities/session/model/session.slice';
import { subscriptionSlice } from '@/entities/subscription/model/subscription.slice';
import { userProfileSlice } from '@/entities/user/model/userProfile.slice';
import { loadState, saveState } from '@/shared/lib/storage';
import { shellSlice } from '@/widgets/app-shell/model/shell.slice';
import { ambientSlice } from '@/widgets/ambient/model/ambient.slice';

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  session: sessionSlice.reducer,
  cart: cartSlice.reducer,
  player: playerSlice.reducer,
  shell: shellSlice.reducer,
  ambient: ambientSlice.reducer,
  engagement: engagementSlice.reducer,
  messaging: messageSlice.reducer,
  moderation: moderationSlice.reducer,
  notifications: notificationSlice.reducer,
  orders: orderSlice.reducer,
  subscriptions: subscriptionSlice.reducer,
  userProfiles: userProfileSlice.reducer,
});

const persistedState = loadState();

const preloadedState = persistedState
  ? {
      ...persistedState,
      player: {
        ...playerSlice.getInitialState(),
        ...(persistedState.player ?? {}),
      },
      engagement: {
        ...engagementSlice.getInitialState(),
        ...(persistedState.engagement ?? {}),
      },
      messaging: {
        ...messageSlice.getInitialState(),
        ...(persistedState.messaging ?? {}),
      },
      moderation: {
        ...moderationSlice.getInitialState(),
        ...(persistedState.moderation ?? {}),
      },
      notifications: {
        ...notificationSlice.getInitialState(),
        ...(persistedState.notifications ?? {}),
      },
      orders: {
        ...orderSlice.getInitialState(),
        ...(persistedState.orders ?? {}),
      },
      subscriptions: {
        ...subscriptionSlice.getInitialState(),
        ...(persistedState.subscriptions ?? {}),
      },
      userProfiles: {
        ...userProfileSlice.getInitialState(),
        ...(persistedState.userProfiles ?? {}),
      },
    }
  : undefined;

export const store = configureStore({
  reducer: rootReducer,
  preloadedState,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

store.subscribe(() => {
  saveState({
    session: store.getState().session,
    cart: store.getState().cart,
    player: {
      volume: store.getState().player.volume,
    },
    engagement: store.getState().engagement,
    messaging: store.getState().messaging,
    moderation: store.getState().moderation,
    notifications: store.getState().notifications,
    orders: store.getState().orders,
    subscriptions: store.getState().subscriptions,
    userProfiles: store.getState().userProfiles,
  });
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
