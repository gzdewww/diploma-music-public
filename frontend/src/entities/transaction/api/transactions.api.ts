import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { TransactionRecord, TransactionType } from '@/entities/order/model/order.types';

type BackendTransaction = Omit<TransactionRecord, 'type' | 'userDisplayName' | 'amount' | 'status'> & {
  type: string;
  amount: number | string;
  status: string;
};

const mapTransactionType = (type: string): TransactionType => {
  if (type === 'CHECKOUT_DEBIT') return 'PURCHASE';
  if (type === 'CHECKOUT_CREDIT') return 'SALE';
  if (type === 'ADMIN_CREDIT') return 'ADMIN_GRANT';
  if (type === 'TOP_UP' || type === 'PAYOUT_REQUEST') return type;
  return 'PURCHASE';
};

const mapTransaction = (transaction: BackendTransaction): TransactionRecord => ({
  ...transaction,
  type: mapTransactionType(transaction.type),
  userDisplayName: transaction.userId,
  amount: Number(transaction.amount),
  status: transaction.status === 'PENDING' || transaction.status === 'FAILED' ? transaction.status : 'COMPLETED',
});

export const transactionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<TransactionRecord[], string>({
      query: (userId) => `/api/ledger/transactions?targetUserId=${encodeURIComponent(userId)}`,
      transformResponse: (response: ApiEnvelope<BackendTransaction[]>) => response.data.map(mapTransaction),
      providesTags: ['Transaction'],
    }),
    topUp: builder.mutation<
      TransactionRecord,
      { userId: string; amount: number; note?: string }
    >({
      query: (body) => ({ url: '/api/ledger/top-up', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<BackendTransaction>) => mapTransaction(response.data),
      invalidatesTags: ['Transaction', 'Session'],
    }),
    adminCredit: builder.mutation<
      TransactionRecord,
      { userId: string; amount: number; note?: string }
    >({
      query: ({ userId, ...body }) => ({
        url: `/api/ledger/admin-credit?targetUserId=${encodeURIComponent(userId)}`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiEnvelope<BackendTransaction>) => mapTransaction(response.data),
      invalidatesTags: ['Transaction', 'Session'],
    }),
  }),
});

export const { useGetTransactionsQuery, useTopUpMutation, useAdminCreditMutation } = transactionsApi;
