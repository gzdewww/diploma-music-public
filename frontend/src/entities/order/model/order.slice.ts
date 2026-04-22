import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  LicenseRecord,
  OrderState,
  PayoutRequest,
  PurchaseOrder,
  TransactionRecord,
} from '@/entities/order/model/order.types';

const initialState: OrderState = {
  purchases: [],
  licenses: [],
  transactions: [],
  payoutRequests: [],
};

export const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    addPurchase: (state, action: PayloadAction<PurchaseOrder>) => {
      state.purchases.unshift(action.payload);
    },
    addLicenseRecords: (state, action: PayloadAction<LicenseRecord[]>) => {
      state.licenses.unshift(...action.payload);
    },
    addTransactions: (state, action: PayloadAction<TransactionRecord[]>) => {
      state.transactions.unshift(...action.payload);
    },
    addPayoutRequest: (state, action: PayloadAction<PayoutRequest>) => {
      state.payoutRequests.unshift(action.payload);
    },
    setPayoutRequestStatus: (
      state,
      action: PayloadAction<{ id: string; status: PayoutRequest['status']; note?: string }>,
    ) => {
      const target = state.payoutRequests.find((request) => request.id === action.payload.id);

      if (!target) {
        return;
      }

      target.status = action.payload.status;
      if (action.payload.note) {
        target.note = action.payload.note;
      }
    },
  },
});

export const {
  addPurchase,
  addLicenseRecords,
  addTransactions,
  addPayoutRequest,
  setPayoutRequestStatus,
} = orderSlice.actions;
