import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { env } from '@/shared/config/env';
import { createLocalTrackFromUpload, getLocalCatalog, getLocalTrackById, updateLocalTrackLifecycle } from '@/entities/track/api/localCatalog';
import type { ApiEnvelope } from '@/shared/api/types';
import type {
  CatalogTracksParams,
  CatalogTracksResponse,
  TrackLifecycleStatus,
  TrackSummary,
  TrackUploadPayload,
} from '@/entities/track/model/track.types';

export interface TrackLifecycleUpdatePayload {
  trackId: string;
  lifecycleStatus: TrackLifecycleStatus;
}

type BackendTrack = Omit<TrackSummary, 'likes' | 'isPublished' | 'isArchived' | 'album' | 'coverUrl'>;
const unwrap = <T>(result: unknown): T => (result as ApiEnvelope<T>).data;
const enrich = (track: BackendTrack): TrackSummary => ({
  ...track,
  likes: 0,
  isPublished: track.lifecycleStatus === 'PUBLISHED',
  isArchived: track.lifecycleStatus === 'ARCHIVED',
  album: undefined,
  coverUrl: undefined,
});

const shouldUseLocalMock = env.useLocalData && import.meta.env.DEV;

export const tracksApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCatalogTracks: builder.query<CatalogTracksResponse, CatalogTracksParams | void>({
      async queryFn(arg, _api, _extraOptions, baseQuery) {
        const params = arg ?? {};

        if (shouldUseLocalMock) {
          return { data: getLocalCatalog(params) };
        }

        const result = await baseQuery({ url: '/api/tracks/catalog', params });
        if (result.error) return { error: result.error as FetchBaseQueryError };

        const page = unwrap<{ items: BackendTrack[]; page: number; pageSize: number; total: number }>(result.data);
        return {
          data: {
            items: page.items.map(enrich),
            page: page.page,
            pageSize: page.pageSize,
            total: page.total,
          },
        };
      },
      providesTags: ['Track'],
    }),

    getTrackById: builder.query<TrackSummary, string>({
      async queryFn(trackId, _api, _extraOptions, baseQuery) {
        if (shouldUseLocalMock) {
          const localTrack = getLocalTrackById(trackId);
          if (!localTrack) {
            return {
              error: {
                status: 404,
                data: { message: 'Track not found in local catalog' },
              } as FetchBaseQueryError,
            };
          }
          return { data: localTrack };
        }

        const result = await baseQuery({ url: `/api/tracks/${trackId}` });
        if (result.error) return { error: result.error as FetchBaseQueryError };
        return { data: enrich(unwrap<BackendTrack>(result.data)) };
      },
      providesTags: (_result, _error, trackId) => [{ type: 'Track', id: trackId }],
    }),

    createTrack: builder.mutation<{ id: string; lifecycleStatus: TrackLifecycleStatus }, TrackUploadPayload>({
      async queryFn(payload, _api, _extraOptions, baseQuery) {
        if (shouldUseLocalMock) {
          const track = createLocalTrackFromUpload(payload, {
            producerDisplayName: 'local.producer',
            publishNow: payload.publishNow ?? true,
          });
          return { data: { id: track.id, lifecycleStatus: track.lifecycleStatus } };
        }

        const result = await baseQuery({
          url: '/api/tracks',
          method: 'POST',
          body: {
            title: payload.title,
            bpm: payload.bpm,
            key: payload.key,
            genres: payload.genres,
            tags: payload.tags,
            basicPrice: payload.basicPrice,
            premiumPrice: payload.premiumPrice,
            exclusivePrice: payload.exclusivePrice,
            publishNow: payload.publishNow ?? true,
          },
        });
        if (result.error) return { error: result.error as FetchBaseQueryError };
        const track = enrich(unwrap<BackendTrack>(result.data));
        return { data: { id: track.id, lifecycleStatus: track.lifecycleStatus } };
      },
      invalidatesTags: ['Track'],
    }),

    updateTrackLifecycle: builder.mutation<TrackSummary, TrackLifecycleUpdatePayload>({
      async queryFn(payload, _api, _extraOptions, baseQuery) {
        if (shouldUseLocalMock) {
          const localTrack = updateLocalTrackLifecycle(payload.trackId, payload.lifecycleStatus);
          if (!localTrack) {
            return {
              error: {
                status: 404,
                data: { message: 'Track not found in local catalog' },
              } as FetchBaseQueryError,
            };
          }

          return { data: localTrack };
        }

        const result = await baseQuery({
          url: `/api/tracks/${payload.trackId}/lifecycle`,
          method: 'PATCH',
          body: { lifecycleStatus: payload.lifecycleStatus },
        });
        if (result.error) return { error: result.error as FetchBaseQueryError };
        return { data: enrich(unwrap<BackendTrack>(result.data)) };
      },
      invalidatesTags: (_r, _e, payload) => ['Track', { type: 'Track', id: payload.trackId }],
    }),
  }),
});

export const {
  useGetCatalogTracksQuery,
  useGetTrackByIdQuery,
  useCreateTrackMutation,
  useUpdateTrackLifecycleMutation,
} = tracksApi;
