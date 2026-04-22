import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';

export const selectMessagingState = (state: RootState) => state.messaging;

export const selectMessagingTransportMode = createSelector(
  selectMessagingState,
  (messaging) => messaging.transportMode,
);

export const selectMessagingConversations = createSelector(
  selectMessagingState,
  (messaging) => messaging.conversations,
);

export const selectMessagingConversationsSorted = createSelector(
  selectMessagingConversations,
  (conversations) => {
    return [...conversations].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  },
);

export const selectActiveConversationId = createSelector(
  selectMessagingState,
  (messaging) => messaging.activeConversationId,
);

export const selectMessagesByConversationId = (conversationId: string) =>
  createSelector(selectMessagingState, (messaging) => {
    return messaging.messagesByConversationId[conversationId] ?? [];
  });

export const selectActiveConversation = createSelector(
  selectMessagingConversations,
  selectActiveConversationId,
  (conversations, activeConversationId) => {
    if (!activeConversationId) {
      return null;
    }

    return conversations.find((conversation) => conversation.id === activeConversationId) ?? null;
  },
);

export const selectUnreadMessagesTotal = (viewerUserId: string) =>
  createSelector(selectMessagingConversations, (conversations) => {
    if (!viewerUserId) {
      return 0;
    }

    return conversations.reduce((acc, conversation) => {
      return acc + (conversation.unreadByUserId[viewerUserId] ?? 0);
    }, 0);
  });
