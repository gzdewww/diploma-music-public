import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { OrderState, PurchaseOrder } from '@/entities/order/model/order.types';

const initialState: OrderState = {
  purchases: [],
};

export const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    addPurchase: (state, action: PayloadAction<PurchaseOrder>) => {
      state.purchases.unshift(action.payload);
    },
  },
});

export const { addPurchase } = orderSlice.actions;
