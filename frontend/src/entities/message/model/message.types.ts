import type { AppRole } from '@/entities/session/model/session.types';

export type MessagingContextType = 'GENERAL' | 'TRACK' | 'ORDER' | 'SUPPORT';

export interface MessageConversation {
  id: string;
  title: string;
  contextType: MessagingContextType;
  contextId?: string;
  participantIds: string[];
  latestMessagePreview: string;
  latestMessageAt: string;
  updatedAt: string;
  unreadByUserId: Record<string, number>;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  authorId: string;
  authorDisplayName: string;
  authorRole: AppRole | 'SYSTEM';
  body: string;
  createdAt: string;
  delivery: 'SENT' | 'PENDING' | 'FAILED';
  source: 'REALTIME';
}

export interface MessagingState {
  conversations: MessageConversation[];
  messagesByConversationId: Record<string, ConversationMessage[]>;
  activeConversationId: string | null;
  transportMode: 'REALTIME_READY';
}
