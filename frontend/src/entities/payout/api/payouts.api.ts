import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { PayoutRequest, ProducerBalanceSnapshot } from '@/entities/payout/model/payout.types';

export const payoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPayouts: builder.query<PayoutRequest[], string>({
      query: (producerId) => `/api/payouts?targetProducerId=${encodeURIComponent(producerId)}`,
      transformResponse: (response: ApiEnvelope<PayoutRequest[]>) => response.data,
    }),
    getPayoutSnapshot: builder.query<ProducerBalanceSnapshot, string>({
      query: (producerId) => `/api/payouts/snapshot?targetProducerId=${encodeURIComponent(producerId)}`,
      transformResponse: (response: ApiEnvelope<ProducerBalanceSnapshot>) => response.data,
    }),
    createPayoutRequest: builder.mutation<PayoutRequest, { producerId: string; amount: number; note?: string }>({
      query: (body) => ({ url: '/api/payouts', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<PayoutRequest>) => response.data,
    }),
  }),
});

export const { useGetPayoutsQuery, useGetPayoutSnapshotQuery, useCreatePayoutRequestMutation } = payoutsApi;
