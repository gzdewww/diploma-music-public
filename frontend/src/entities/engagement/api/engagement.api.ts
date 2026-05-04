import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';

interface LikeDto {
  id: string;
  trackId: string;
  userId: string;
  createdAt: string;
}

interface FavoriteDto {
  id: string;
  userId: string;
  trackId: string;
  createdAt: string;
}

interface LikeStatsDto {
  trackId: string;
  likesCount: number;
  likedByUser: boolean;
}

export const engagementApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyLikes: builder.query<string[], void>({
      query: () => '/api/likes',
      transformResponse: (response: ApiEnvelope<LikeDto[]>) => response.data.map((like) => like.trackId),
      providesTags: ['Engagement'],
    }),
    getMyFavorites: builder.query<string[], void>({
      query: () => '/api/favorites',
      transformResponse: (response: ApiEnvelope<FavoriteDto[]>) => response.data.map((favorite) => favorite.trackId),
      providesTags: ['Engagement'],
    }),
    setTrackLiked: builder.mutation<LikeStatsDto, { trackId: string; liked: boolean }>({
      query: ({ trackId, liked }) =>
        `/api/likes/toggle?trackId=${encodeURIComponent(trackId)}&liked=${liked ? 'true' : 'false'}`,
      transformResponse: (response: ApiEnvelope<LikeStatsDto>) => response.data,
      invalidatesTags: ['Engagement', 'Track'],
    }),
    setTrackFavorite: builder.mutation<string[], { trackId: string; favorite: boolean }>({
      query: ({ trackId, favorite }) =>
        `/api/favorites/toggle?trackId=${encodeURIComponent(trackId)}&favorite=${favorite ? 'true' : 'false'}`,
      transformResponse: (response: ApiEnvelope<FavoriteDto[]>) => response.data.map((favorite) => favorite.trackId),
      invalidatesTags: ['Engagement'],
    }),
  }),
});

export const {
  useGetMyFavoritesQuery,
  useGetMyLikesQuery,
  useSetTrackFavoriteMutation,
  useSetTrackLikedMutation,
} = engagementApi;
