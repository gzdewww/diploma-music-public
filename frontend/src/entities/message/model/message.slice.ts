import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MessagingState } from '@/entities/message/model/message.types';

const initialState: MessagingState = {
  conversations: [],
  messagesByConversationId: {},
  activeConversationId: null,
  transportMode: 'REALTIME_READY',
};

export const messageSlice = createSlice({
  name: 'messaging',
  initialState,
  reducers: {
    openConversation: (
      state,
      action: PayloadAction<{ conversationId: string; viewerUserId?: string }>,
    ) => {
      state.activeConversationId = action.payload.conversationId;
    },
  },
});

export const { openConversation } = messageSlice.actions;
