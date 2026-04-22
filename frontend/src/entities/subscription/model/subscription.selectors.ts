import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';
import { normalizeProducerFollowKey } from '@/entities/subscription/model/subscription.types';

export const selectSubscriptionState = (state: RootState) => state.subscriptions;

export const selectFollowedProducers = createSelector(selectSubscriptionState, (subscriptions) => {
  return subscriptions.followedProducers ?? [];
});

export const selectFollowEvents = createSelector(selectSubscriptionState, (subscriptions) => {
  return subscriptions.followEvents ?? [];
});

export const selectFollowedProducerNames = createSelector(selectFollowedProducers, (entries) => {
  return entries.map((entry) => entry.displayName);
});

export const selectFollowedProducerKeySet = createSelector(selectFollowedProducers, (entries) => {
  return new Set(entries.map((entry) => entry.key));
});

export const selectIsFollowingProducer = (producerIdentity: string) =>
  createSelector(selectFollowedProducers, (entries) => {
    const key = normalizeProducerFollowKey(producerIdentity);

    if (!key) {
      return false;
    }

    return entries.some((entry) => entry.key === key);
  });

export const selectRecentFollowEvents = (limit = 8) =>
  createSelector(selectFollowEvents, (events) => {
    return events.slice(0, limit);
  });
