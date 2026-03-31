import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { cartSlice } from '@/entities/cart/model/cart.slice';
import { engagementSlice } from '@/entities/engagement/model/engagement.slice';
import { orderSlice } from '@/entities/order/model/order.slice';
import { playerSlice } from '@/entities/player/model/player.slice';
import { sessionSlice } from '@/entities/session/model/session.slice';
import { subscriptionSlice } from '@/entities/subscription/model/subscription.slice';
import { loadState, saveState } from '@/shared/lib/storage';
import { shellSlice } from '@/widgets/app-shell/model/shell.slice';

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  session: sessionSlice.reducer,
  cart: cartSlice.reducer,
  player: playerSlice.reducer,
  shell: shellSlice.reducer,
  engagement: engagementSlice.reducer,
  orders: orderSlice.reducer,
  subscriptions: subscriptionSlice.reducer,
});

const persistedState = loadState();

const preloadedState = persistedState
  ? {
      ...persistedState,
      player: {
        ...playerSlice.getInitialState(),
        ...(persistedState.player ?? {}),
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
    orders: store.getState().orders,
    subscriptions: store.getState().subscriptions,
  });
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
