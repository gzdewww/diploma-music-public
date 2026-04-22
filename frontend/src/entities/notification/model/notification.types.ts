export type NotificationType =
  | 'COMMENT'
  | 'PRODUCER_REPLY'
  | 'FOLLOW'
  | 'PURCHASE'
  | 'REPORT'
  | 'MESSAGE'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  createdAt: string;
  type: NotificationType;
  title: string;
  description: string;
  actionPath?: string;
  actionLabel?: string;
  relatedEntityId?: string;
  isRead: boolean;
  source: 'LOCAL_EVENT' | 'REALTIME_BOUNDARY';
}

export interface CreateNotificationPayload {
  type: NotificationType;
  title: string;
  description: string;
  actionPath?: string;
  actionLabel?: string;
  relatedEntityId?: string;
  source?: AppNotification['source'];
  markAsRead?: boolean;
}

export interface NotificationsState {
  items: AppNotification[];
  transportMode: 'LOCAL_DEMO' | 'REALTIME_READY';
  lastEventAt: string | null;
}
