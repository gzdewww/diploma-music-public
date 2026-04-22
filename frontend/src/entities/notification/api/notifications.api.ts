import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { AppNotification } from '@/entities/notification/model/notification.types';

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<AppNotification[], string>({
      query: (userId) => `/api/notifications?userId=${userId}`,
      transformResponse: (response: ApiEnvelope<AppNotification[]>) => response.data,
    }),
  }),
});
