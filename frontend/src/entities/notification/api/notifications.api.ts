import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { AppNotification } from '@/entities/notification/model/notification.types';

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<AppNotification[], string>({
      query: (userId) => `/api/notifications?targetUserId=${encodeURIComponent(userId)}`,
      transformResponse: (response: ApiEnvelope<AppNotification[]>) => response.data,
      providesTags: ['Notification'],
    }),
    markNotificationRead: builder.mutation<boolean, { userId: string; notificationId: string }>({
      query: ({ userId, notificationId }) => ({
        url: `/api/notifications/${notificationId}/read?targetUserId=${encodeURIComponent(userId)}`,
        method: 'PATCH',
      }),
      transformResponse: (response: ApiEnvelope<boolean>) => response.data,
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: builder.mutation<boolean, { userId: string }>({
      query: ({ userId }) => ({
        url: `/api/notifications/read-all?targetUserId=${encodeURIComponent(userId)}`,
        method: 'PATCH',
      }),
      transformResponse: (response: ApiEnvelope<boolean>) => response.data,
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
