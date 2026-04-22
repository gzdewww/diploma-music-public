import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';

export const selectNotificationsState = (state: RootState) => state.notifications;

export const selectNotifications = createSelector(selectNotificationsState, (notifications) => {
  return notifications.items;
});

export const selectNotificationsSorted = createSelector(selectNotifications, (items) => {
  return [...items].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
});

export const selectUnreadNotifications = createSelector(selectNotificationsSorted, (items) => {
  return items.filter((item) => !item.isRead);
});

export const selectUnreadNotificationCount = createSelector(
  selectUnreadNotifications,
  (items) => items.length,
);

export const selectNotificationTransportMode = createSelector(
  selectNotificationsState,
  (notifications) => notifications.transportMode,
);

export const selectLastNotificationAt = createSelector(
  selectNotificationsState,
  (notifications) => notifications.lastEventAt,
);
