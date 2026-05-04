import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';

export interface ServerConversation {
  id: string;
  participantId: string;
  latestMessagePreview: string;
  latestMessageAt: string;
}

export interface ServerMessage {
  id: string;
  chatId: string;
  senderId: string;
  recipientId: string;
  content: string;
  createdAt: string;
}

export const messagesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMessageConversations: builder.query<ServerConversation[], void>({
      query: () => '/api/messages/conversations',
      transformResponse: (response: ApiEnvelope<ServerConversation[]>) => response.data,
      providesTags: ['Message'],
    }),
    getMessageHistory: builder.query<ServerMessage[], string>({
      query: (withUserId) => `/api/messages/history?withUserId=${encodeURIComponent(withUserId)}`,
      transformResponse: (response: ApiEnvelope<ServerMessage[]>) => response.data,
      providesTags: (_result, _error, withUserId) => [{ type: 'Message', id: withUserId }],
    }),
    sendMessage: builder.mutation<ServerMessage, { recipientId: string; content: string }>({
      query: (body) => ({ url: '/api/messages', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<ServerMessage>) => response.data,
      invalidatesTags: (_result, _error, arg) => ['Message', { type: 'Message', id: arg.recipientId }],
    }),
  }),
});

export const {
  useGetMessageConversationsQuery,
  useGetMessageHistoryQuery,
  useSendMessageMutation,
} = messagesApi;
