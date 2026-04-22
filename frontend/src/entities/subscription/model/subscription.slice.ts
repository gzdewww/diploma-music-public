import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  SubscriptionState,
  ToggleProducerFollowPayload,
} from '@/entities/subscription/model/subscription.types';
import { normalizeProducerFollowKey } from '@/entities/subscription/model/subscription.types';

const initialState: SubscriptionState = {
  followedProducerNames: [],
  followedProducers: [],
  followEvents: [],
};

const resolvePayload = (payload: string | ToggleProducerFollowPayload): ToggleProducerFollowPayload => {
  if (typeof payload === 'string') {
    return {
      producerName: payload,
      source: 'SYSTEM',
    };
  }

  return {
    ...payload,
    source: payload.source ?? 'SYSTEM',
  };
};

const appendFollowEvent = (
  state: SubscriptionState,
  payload: {
    producerKey: string;
    producerDisplayName: string;
    type: 'FOLLOWED' | 'UNFOLLOWED';
    source: ToggleProducerFollowPayload['source'];
  },
) => {
  state.followEvents.unshift({
    id: `follow-event-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`,
    createdAt: new Date().toISOString(),
    type: payload.type,
    producerKey: payload.producerKey,
    producerDisplayName: payload.producerDisplayName,
    source: payload.source ?? 'SYSTEM',
  });

  if (state.followEvents.length > 120) {
    state.followEvents = state.followEvents.slice(0, 120);
  }
};

const migrateLegacyFollows = (state: SubscriptionState) => {
  if (!Array.isArray(state.followedProducers)) {
    state.followedProducers = [];
  }

  if (!Array.isArray(state.followedProducerNames)) {
    state.followedProducerNames = [];
  }

  const existingKeys = new Set(state.followedProducers.map((entry) => entry.key));

  state.followedProducerNames.forEach((name) => {
    const key = normalizeProducerFollowKey(name);

    if (!key || existingKeys.has(key)) {
      return;
    }

    state.followedProducers.push({
      key,
      displayName: name,
      profileUserId: null,
      followedAt: new Date().toISOString(),
      source: 'SYSTEM',
    });
  });

  state.followedProducerNames = state.followedProducers.map((entry) => entry.displayName);
};

export const subscriptionSlice = createSlice({
  name: 'subscriptions',
  initialState,
  reducers: {
    toggleProducerFollow: (state, action: PayloadAction<string | ToggleProducerFollowPayload>) => {
      migrateLegacyFollows(state);

      const payload = resolvePayload(action.payload);
      const producerName = payload.producerName.trim();

      if (!producerName) {
        return;
      }

      const key = normalizeProducerFollowKey(producerName);
      const index = state.followedProducers.findIndex((entry) => entry.key === key);

      if (index >= 0) {
        const current = state.followedProducers[index];
        state.followedProducers = state.followedProducers.filter((entry) => entry.key !== key);
        state.followedProducerNames = state.followedProducers.map((entry) => entry.displayName);

        appendFollowEvent(state, {
          producerKey: key,
          producerDisplayName: current?.displayName ?? producerName,
          type: 'UNFOLLOWED',
          source: payload.source,
        });

        return;
      }

      state.followedProducers.push({
        key,
        displayName: producerName,
        profileUserId: payload.profileUserId ?? null,
        followedAt: new Date().toISOString(),
        source: payload.source ?? 'SYSTEM',
      });
      state.followedProducerNames = state.followedProducers.map((entry) => entry.displayName);

      appendFollowEvent(state, {
        producerKey: key,
        producerDisplayName: producerName,
        type: 'FOLLOWED',
        source: payload.source,
      });
    },
  },
});

export const { toggleProducerFollow } = subscriptionSlice.actions;
