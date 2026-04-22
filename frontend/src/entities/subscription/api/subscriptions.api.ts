import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { FollowedProducerEntry } from '@/entities/subscription/model/subscription.types';

export const subscriptionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptions: builder.query<FollowedProducerEntry[], string>({
      query: (buyerId) => `/api/subscriptions?buyerId=${buyerId}`,
      transformResponse: (response: ApiEnvelope<FollowedProducerEntry[]>) => response.data,
    }),
  }),
});
