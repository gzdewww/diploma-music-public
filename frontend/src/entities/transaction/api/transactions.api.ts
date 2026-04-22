import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { TransactionRecord } from '@/entities/transaction/model/transaction.types';

export const transactionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<TransactionRecord[], string>({
      query: (userId) => `/api/ledger/transactions?userId=${userId}`,
      transformResponse: (response: ApiEnvelope<TransactionRecord[]>) => response.data,
    }),
    topUp: builder.mutation<
      TransactionRecord,
      { userId: string; amount: number; note?: string }
    >({
      query: (body) => ({ url: '/api/ledger/top-up', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<TransactionRecord>) => response.data,
    }),
    adminCredit: builder.mutation<
      TransactionRecord,
      { userId: string; amount: number; note?: string }
    >({
      query: (body) => ({ url: '/api/ledger/admin-credit', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<TransactionRecord>) => response.data,
    }),
  }),
});

export const { useGetTransactionsQuery, useTopUpMutation, useAdminCreditMutation } = transactionsApi;
