import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SubscriptionState } from '@/entities/subscription/model/subscription.types';

const initialState: SubscriptionState = {
  followedProducerNames: [],
};

export const subscriptionSlice = createSlice({
  name: 'subscriptions',
  initialState,
  reducers: {
    toggleProducerFollow: (state, action: PayloadAction<string>) => {
      const producerName = action.payload.trim();

      if (!producerName) {
        return;
      }

      const exists = state.followedProducerNames.includes(producerName);

      if (exists) {
        state.followedProducerNames = state.followedProducerNames.filter((name) => name !== producerName);
        return;
      }

      state.followedProducerNames.push(producerName);
    },
  },
});

export const { toggleProducerFollow } = subscriptionSlice.actions;
