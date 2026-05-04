import { createSlice } from '@reduxjs/toolkit';
import type { OrderState } from '@/entities/order/model/order.types';

const initialState: OrderState = {
  purchases: [],
  licenses: [],
  transactions: [],
  payoutRequests: [],
};

export const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
});
