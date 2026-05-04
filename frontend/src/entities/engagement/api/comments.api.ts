import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { AppRole } from '@/entities/session/model/session.types';
import type { TrackComment } from '@/entities/engagement/model/engagement.types';

interface BackendComment {
  id: string;
  trackId: string;
  parentId: string | null;
  authorId: string;
  authorRole: AppRole | 'GUEST';
  content: string;
  createdAt: string;
}

interface CreateCommentPayload {
  trackId: string;
  parentId?: string | null;
  content: string;
  authorDisplayName: string;
  authorAvatarUrl?: string | null;
}

const mapComment = (
  comment: BackendComment,
  authorMeta?: { displayName: string; avatarUrl?: string | null },
): TrackComment => ({
  id: comment.id,
  trackId: comment.trackId,
  parentId: comment.parentId ?? null,
  author: {
    userId: comment.authorId,
    displayName: authorMeta?.displayName ?? comment.authorId,
    role: comment.authorRole,
    avatarUrl: authorMeta?.avatarUrl ?? null,
  },
  content: comment.content,
  createdAt: comment.createdAt,
  updatedAt: comment.createdAt,
  isProducerReply: comment.authorRole === 'PRODUCER' && Boolean(comment.parentId),
});

export const commentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getComments: builder.query<TrackComment[], string>({
      query: (trackId) => `/api/comments?trackId=${encodeURIComponent(trackId)}`,
      transformResponse: (response: ApiEnvelope<BackendComment[]>) => response.data.map((comment) => mapComment(comment)),
      providesTags: (_result, _error, trackId) => [{ type: 'Comment', id: trackId }],
    }),
    createComment: builder.mutation<TrackComment, CreateCommentPayload>({
      query: ({ trackId, parentId, content }) => ({
        url: '/api/comments',
        method: 'POST',
        body: {
          trackId,
          parentId: parentId ?? null,
          content,
        },
      }),
      transformResponse: (response: ApiEnvelope<BackendComment>, _meta, arg) =>
        mapComment(response.data, {
          displayName: arg.authorDisplayName,
          avatarUrl: arg.authorAvatarUrl ?? null,
        }),
      invalidatesTags: (_result, _error, arg) => [{ type: 'Comment', id: arg.trackId }],
    }),
  }),
});

export const { useGetCommentsQuery, useCreateCommentMutation } = commentsApi;
