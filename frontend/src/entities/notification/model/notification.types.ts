export type NotificationType =
  | 'COMMENT'
  | 'PRODUCER_REPLY'
  | 'FOLLOW'
  | 'PURCHASE'
  | 'REPORT'
  | 'MESSAGE'
  | 'PAYOUT'
  | 'REGISTRATION'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  userId?: string;
  createdAt: string;
  type: NotificationType;
  title: string;
  description: string;
  actionPath?: string;
  actionLabel?: string;
  relatedEntityId?: string;
  isRead: boolean;
  source: 'REALTIME_BOUNDARY' | 'SERVER_PUSH' | 'SERVER_SNAPSHOT';
}

export interface NotificationsState {
  items: AppNotification[];
  transportMode: 'REALTIME_READY' | 'WEBSOCKET_CONNECTED' | 'WEBSOCKET_OFFLINE';
  lastEventAt: string | null;
}
