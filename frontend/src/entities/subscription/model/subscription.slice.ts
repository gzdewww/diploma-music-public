import { createSlice } from '@reduxjs/toolkit';
import type { SubscriptionState } from '@/entities/subscription/model/subscription.types';

const initialState: SubscriptionState = {
  followedProducerNames: [],
  followedProducers: [],
  followEvents: [],
};

export const subscriptionSlice = createSlice({
  name: 'subscriptions',
  initialState,
  reducers: {},
});
