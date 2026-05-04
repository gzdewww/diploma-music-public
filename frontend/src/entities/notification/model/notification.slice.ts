import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  AppNotification,
  NotificationsState,
} from '@/entities/notification/model/notification.types';

const initialState: NotificationsState = {
  items: [],
  transportMode: 'WEBSOCKET_OFFLINE',
  lastEventAt: null,
};

const normalizeServerNotification = (item: AppNotification): AppNotification => ({
  ...item,
  source: item.source ?? 'SERVER_SNAPSHOT',
});

export const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    replaceNotifications: (state, action: PayloadAction<AppNotification[]>) => {
      state.items = action.payload.map(normalizeServerNotification);
      state.lastEventAt = state.items[0]?.createdAt ?? null;
    },
    upsertNotification: (state, action: PayloadAction<AppNotification>) => {
      const normalized = normalizeServerNotification(action.payload);
      const index = state.items.findIndex((item) => item.id === normalized.id);

      if (index >= 0) {
        state.items[index] = normalized;
      } else {
        state.items.unshift(normalized);
      }

      state.lastEventAt = normalized.createdAt;
    },
    markNotificationRead: (state, action: PayloadAction<string>) => {
      const target = state.items.find((item) => item.id === action.payload);

      if (target) {
        target.isRead = true;
      }
    },
    markAllNotificationsRead: (state) => {
      state.items.forEach((item) => {
        item.isRead = true;
      });
    },
    clearNotifications: (state) => {
      state.items = [];
      state.lastEventAt = null;
    },
    setNotificationsTransportMode: (
      state,
      action: PayloadAction<NotificationsState['transportMode']>,
    ) => {
      state.transportMode = action.payload;
    },
  },
});

export const {
  replaceNotifications,
  upsertNotification,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
  setNotificationsTransportMode,
} = notificationSlice.actions;
