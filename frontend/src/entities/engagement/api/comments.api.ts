import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { TrackComment } from '@/entities/engagement/model/engagement.types';

export const commentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getComments: builder.query<TrackComment[], string>({
      query: (trackId) => `/api/comments?trackId=${trackId}`,
      transformResponse: (response: ApiEnvelope<TrackComment[]>) => response.data,
    }),
  }),
});
