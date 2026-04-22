import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { PayoutRequest } from '@/entities/payout/model/payout.types';

export const payoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPayouts: builder.query<PayoutRequest[], string>({
      query: (producerId) => `/api/payouts?producerId=${producerId}`,
      transformResponse: (response: ApiEnvelope<PayoutRequest[]>) => response.data,
    }),
  }),
});
