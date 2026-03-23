import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { cartSlice } from '@/entities/cart/model/cart.slice';
import { playerSlice } from '@/entities/player/model/player.slice';
import { sessionSlice } from '@/entities/session/model/session.slice';
import { loadState, saveState } from '@/shared/lib/storage';

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  session: sessionSlice.reducer,
  cart: cartSlice.reducer,
  player: playerSlice.reducer,
});

const persistedState = loadState();

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: persistedState,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

store.subscribe(() => {
  saveState({
    session: store.getState().session,
    cart: store.getState().cart,
  });
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
