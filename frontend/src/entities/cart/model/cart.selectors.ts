import type { RootState } from '@/app/providers/store/store';

export const selectCartItems = (state: RootState) => state.cart.items;

export const selectCartTotal = (state: RootState) =>
  state.cart.items.reduce((acc, item) => acc + item.price, 0);

export const selectCartCount = (state: RootState) => state.cart.items.length;

export const selectCartSummaryText = (state: RootState) => {
  const count = state.cart.items.length;
  const total = state.cart.items.reduce((acc, item) => acc + item.price, 0);
  return `${count} · ${total} ток.`;
};
