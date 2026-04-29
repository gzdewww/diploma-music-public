import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { FollowedProducerEntry } from '@/entities/subscription/model/subscription.types';

export const subscriptionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptions: builder.query<FollowedProducerEntry[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/subscriptions', arg),
      transformResponse: (response: ApiEnvelope<FollowedProducerEntry[]>) => response.data,
    }),
  }),
});

export const { useGetSubscriptionsQuery } = subscriptionsApi;
