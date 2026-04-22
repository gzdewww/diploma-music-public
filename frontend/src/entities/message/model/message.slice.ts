import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  ConversationMessage,
  EnsureMessagingBootstrapPayload,
  MessageConversation,
  MessagingState,
  SendLocalMessagePayload,
} from '@/entities/message/model/message.types';

const initialState: MessagingState = {
  conversations: [],
  messagesByConversationId: {},
  activeConversationId: null,
  transportMode: 'LOCAL_DEMO',
};

const createBootstrapConversations = (payload: EnsureMessagingBootstrapPayload) => {
  const now = new Date().toISOString();
  const supportConversationId = `conv-support-${payload.userId}`;
  const artistConversationId = `conv-collab-${payload.userId}`;

  const conversations: MessageConversation[] = [
    {
      id: supportConversationId,
      title: 'Поддержка платформы',
      contextType: 'SUPPORT',
      participantIds: [payload.userId, 'support.bot'],
      latestMessagePreview: 'Если нужен апдейт по заказу, напишите номер сделки.',
      latestMessageAt: now,
      updatedAt: now,
      unreadByUserId: {
        [payload.userId]: 1,
      },
    },
    {
      id: artistConversationId,
      title: 'Связь с продюсером',
      contextType: 'GENERAL',
      participantIds: [payload.userId, 'producer.demo'],
      latestMessagePreview: 'Могу подготовить альтернативный микс под ваш референс.',
      latestMessageAt: now,
      updatedAt: now,
      unreadByUserId: {
        [payload.userId]: 0,
      },
    },
  ];

  const messagesByConversationId: Record<string, ConversationMessage[]> = {
    [supportConversationId]: [
      {
        id: `msg-${supportConversationId}-1`,
        conversationId: supportConversationId,
        authorId: 'support.bot',
        authorDisplayName: 'Support',
        authorRole: 'SYSTEM',
        body: 'Если нужен апдейт по заказу, напишите номер сделки.',
        createdAt: now,
        delivery: 'SENT',
        source: 'LOCAL_DEMO',
      },
    ],
    [artistConversationId]: [
      {
        id: `msg-${artistConversationId}-1`,
        conversationId: artistConversationId,
        authorId: 'producer.demo',
        authorDisplayName: 'producer.demo',
        authorRole: 'PRODUCER',
        body: 'Могу подготовить альтернативный микс под ваш референс.',
        createdAt: now,
        delivery: 'SENT',
        source: 'LOCAL_DEMO',
      },
    ],
  };

  return {
    conversations,
    messagesByConversationId,
    activeConversationId: supportConversationId,
  };
};

const updateConversationFromMessage = (
  conversation: MessageConversation,
  message: ConversationMessage,
) => {
  conversation.latestMessagePreview = message.body.slice(0, 120);
  conversation.latestMessageAt = message.createdAt;
  conversation.updatedAt = message.createdAt;
};

export const messageSlice = createSlice({
  name: 'messaging',
  initialState,
  reducers: {
    ensureMessagingBootstrap: (state, action: PayloadAction<EnsureMessagingBootstrapPayload>) => {
      const hasConversationForUser = state.conversations.some((conversation) =>
        conversation.participantIds.includes(action.payload.userId),
      );

      if (hasConversationForUser) {
        return;
      }

      const bootstrap = createBootstrapConversations(action.payload);
      state.conversations.unshift(...bootstrap.conversations);
      state.messagesByConversationId = {
        ...bootstrap.messagesByConversationId,
        ...state.messagesByConversationId,
      };

      if (!state.activeConversationId) {
        state.activeConversationId = bootstrap.activeConversationId;
      }
    },
    openConversation: (
      state,
      action: PayloadAction<{ conversationId: string; viewerUserId?: string }>,
    ) => {
      state.activeConversationId = action.payload.conversationId;

      if (!action.payload.viewerUserId) {
        return;
      }

      const conversation = state.conversations.find((item) => item.id === action.payload.conversationId);

      if (!conversation) {
        return;
      }

      conversation.unreadByUserId[action.payload.viewerUserId] = 0;
    },
    sendLocalMessage: (state, action: PayloadAction<SendLocalMessagePayload>) => {
      const text = action.payload.body.trim();

      if (!text) {
        return;
      }

      const now = new Date().toISOString();
      const nextMessage: ConversationMessage = {
        id: `msg-${action.payload.conversationId}-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`,
        conversationId: action.payload.conversationId,
        authorId: action.payload.authorId,
        authorDisplayName: action.payload.authorDisplayName,
        authorRole: action.payload.authorRole,
        body: text,
        createdAt: now,
        delivery: 'SENT',
        source: 'LOCAL_DEMO',
      };

      const queue = state.messagesByConversationId[action.payload.conversationId] ?? [];
      state.messagesByConversationId[action.payload.conversationId] = [...queue, nextMessage];

      const conversation = state.conversations.find((item) => item.id === action.payload.conversationId);

      if (conversation) {
        updateConversationFromMessage(conversation, nextMessage);
      }
    },
  },
});

export const {
  ensureMessagingBootstrap,
  openConversation,
  sendLocalMessage,
} = messageSlice.actions;
