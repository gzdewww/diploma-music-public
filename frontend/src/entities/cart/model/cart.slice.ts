import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, CartState } from '@/entities/cart/model/cart.types';

const initialState: CartState = {
  items: [],
};

type AddCartItemPayload = CartItem;
export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addCartItem: (state, action: PayloadAction<AddCartItemPayload>) => {
      const incoming = action.payload;
      const exists = state.items.some(
        (item) => item.trackId === incoming.trackId && item.license === incoming.license,
      );

      if (!exists) {
        state.items.push(incoming);
      }
    },
    removeCartItem: (
      state,
      action: PayloadAction<{ trackId: string; license: AddCartItemPayload['license'] }>,
    ) => {
      state.items = state.items.filter(
        (item) =>
          !(item.trackId === action.payload.trackId && item.license === action.payload.license),
      );
    },
    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const { addCartItem, removeCartItem, clearCart } = cartSlice.actions;
