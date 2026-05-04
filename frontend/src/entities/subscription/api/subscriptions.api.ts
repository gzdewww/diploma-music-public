import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type {
  FollowedProducerEntry,
  SubscriptionRecord,
} from '@/entities/subscription/model/subscription.types';
import { normalizeProducerFollowKey } from '@/entities/subscription/model/subscription.types';

const mapSubscription = (subscription: SubscriptionRecord): FollowedProducerEntry => ({
  key: normalizeProducerFollowKey(subscription.producerId),
  displayName: subscription.producerDisplayName,
  profileUserId: subscription.producerId,
  followedAt: subscription.createdAt,
  source: 'SYSTEM',
});

export const subscriptionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptions: builder.query<FollowedProducerEntry[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/subscriptions', arg),
      transformResponse: (response: ApiEnvelope<SubscriptionRecord[]>) => response.data.map(mapSubscription),
      providesTags: ['Subscription'],
    }),
    createSubscription: builder.mutation<FollowedProducerEntry, { producerId: string }>({
      query: (body) => ({ url: '/api/subscriptions', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<SubscriptionRecord>) => mapSubscription(response.data),
      invalidatesTags: ['Subscription', 'Notification'],
    }),
    deleteSubscription: builder.mutation<boolean, { producerId: string }>({
      query: ({ producerId }) => ({
        url: `/api/subscriptions/${encodeURIComponent(producerId)}`,
        method: 'DELETE',
      }),
      transformResponse: (response: ApiEnvelope<boolean>) => response.data,
      invalidatesTags: ['Subscription', 'Notification'],
    }),
  }),
});

export const {
  useCreateSubscriptionMutation,
  useDeleteSubscriptionMutation,
  useGetSubscriptionsQuery,
} = subscriptionsApi;
