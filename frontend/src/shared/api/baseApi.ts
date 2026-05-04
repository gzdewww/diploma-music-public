import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '@/shared/config/env';

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: fetchBaseQuery({
    baseUrl: env.apiBaseUrl,
    credentials: 'include',
    prepareHeaders: (headers) => {
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['User', 'Role', 'Genre', 'Track', 'Profile', 'Order', 'License', 'Transaction', 'Payout', 'Report', 'Notification', 'Subscription', 'Comment', 'Message', 'Engagement', 'Session'],
  endpoints: () => ({}),
});
