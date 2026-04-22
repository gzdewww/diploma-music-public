import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { TransactionRecord } from '@/entities/transaction/model/transaction.types';

export const transactionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<TransactionRecord[], string>({
      query: (userId) => `/api/transactions?userId=${userId}`,
      transformResponse: (response: ApiEnvelope<TransactionRecord[]>) => response.data,
    }),
  }),
});
