import type { RootState } from '@/app/providers/store/store';

export const selectSubscriptionState = (state: RootState) => state.subscriptions;
export const selectFollowedProducerNames = (state: RootState) => state.subscriptions.followedProducerNames;
export const selectIsFollowingProducer = (producerName: string) => (state: RootState) =>
  state.subscriptions.followedProducerNames.includes(producerName);
