import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  AppNotification,
  CreateNotificationPayload,
  NotificationsState,
} from '@/entities/notification/model/notification.types';

const initialState: NotificationsState = {
  items: [],
  transportMode: 'LOCAL_DEMO',
  lastEventAt: null,
};

const createNotification = (payload: CreateNotificationPayload): AppNotification => {
  const createdAt = new Date().toISOString();

  return {
    id: `notification-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`,
    createdAt,
    type: payload.type,
    title: payload.title.trim(),
    description: payload.description.trim(),
    actionPath: payload.actionPath,
    actionLabel: payload.actionLabel,
    relatedEntityId: payload.relatedEntityId,
    isRead: Boolean(payload.markAsRead),
    source: payload.source ?? 'LOCAL_EVENT',
  };
};

export const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    pushNotification: (state, action: PayloadAction<CreateNotificationPayload>) => {
      const title = action.payload.title.trim();
      const description = action.payload.description.trim();

      if (!title || !description) {
        return;
      }

      const next = createNotification({
        ...action.payload,
        title,
        description,
      });

      state.items.unshift(next);
      state.lastEventAt = next.createdAt;

      if (state.items.length > 180) {
        state.items = state.items.slice(0, 180);
      }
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
  pushNotification,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
  setNotificationsTransportMode,
} = notificationSlice.actions;
