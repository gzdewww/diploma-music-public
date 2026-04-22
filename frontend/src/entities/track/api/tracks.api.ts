import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { env } from '@/shared/config/env';
import {
  createLocalTrackFromUpload,
  getLocalCatalog,
  getLocalTrackById,
  updateLocalTrackLifecycle,
} from '@/entities/track/api/localCatalog';
import type {
  CatalogTracksParams,
  CatalogTracksResponse,
  TrackLifecycleStatus,
  TrackSummary,
  TrackUploadPayload,
} from '@/entities/track/model/track.types';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface TrackLifecycleUpdatePayload {
  trackId: string;
  lifecycleStatus: TrackLifecycleStatus;
}

export const tracksApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCatalogTracks: builder.query<CatalogTracksResponse, CatalogTracksParams | void>({
      async queryFn(arg, _api, _extraOptions, baseQuery) {
        const params = arg ?? {};

        if (env.useLocalData) {
          await wait(250);
          return { data: getLocalCatalog(params) };
        }

        const result = await baseQuery({ url: '/tracks/catalog', params });
        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return { data: result.data as CatalogTracksResponse };
      },
      providesTags: ['Track'],
    }),

    getTrackById: builder.query<TrackSummary, string>({
      async queryFn(trackId, _api, _extraOptions, baseQuery) {
        if (env.useLocalData) {
          await wait(150);
          const track = getLocalTrackById(trackId);

          if (!track) {
            return {
              error: {
                status: 404,
                data: { message: 'Track not found' },
              } as FetchBaseQueryError,
            };
          }

          return { data: track };
        }

        const result = await baseQuery({ url: `/tracks/${trackId}` });
        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return { data: result.data as TrackSummary };
      },
      providesTags: (_result, _error, trackId) => [{ type: 'Track', id: trackId }],
    }),

    createTrack: builder.mutation<{ id: string; lifecycleStatus: TrackLifecycleStatus }, TrackUploadPayload>({
      async queryFn(payload, api, _extraOptions, baseQuery) {
        if (env.useLocalData) {
          await wait(400);

          const sessionState = api.getState() as {
            session?: { user?: { displayName?: string } };
          };

          const producerDisplayName =
            sessionState.session?.user?.displayName?.trim() || 'local.producer';

          const created = createLocalTrackFromUpload(payload, {
            producerDisplayName,
            publishNow: payload.publishNow ?? true,
          });

          return { data: { id: created.id, lifecycleStatus: created.lifecycleStatus } };
        }

        const formData = new FormData();
        formData.append('title', payload.title);
        formData.append('bpm', String(payload.bpm));
        formData.append('key', payload.key);
        formData.append('genres', JSON.stringify(payload.genres));
        formData.append('tags', JSON.stringify(payload.tags));
        formData.append('basicPrice', String(payload.basicPrice));
        formData.append('premiumPrice', String(payload.premiumPrice));
        formData.append('exclusivePrice', String(payload.exclusivePrice));
        formData.append('publishNow', String(payload.publishNow ?? true));
        formData.append('previewFile', payload.previewFile);

        if (payload.stemsArchive) {
          formData.append('stemsArchive', payload.stemsArchive);
        }

        const result = await baseQuery({
          url: '/tracks',
          method: 'POST',
          body: formData,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return {
          data: result.data as { id: string; lifecycleStatus: TrackLifecycleStatus },
        };
      },
      invalidatesTags: ['Track'],
    }),

    updateTrackLifecycle: builder.mutation<TrackSummary, TrackLifecycleUpdatePayload>({
      async queryFn(payload, _api, _extraOptions, baseQuery) {
        if (env.useLocalData) {
          await wait(180);
          const updated = updateLocalTrackLifecycle(payload.trackId, payload.lifecycleStatus);

          if (!updated) {
            return {
              error: {
                status: 404,
                data: { message: 'Track not found' },
              } as FetchBaseQueryError,
            };
          }

          return { data: updated };
        }

        const result = await baseQuery({
          url: `/tracks/${payload.trackId}/lifecycle`,
          method: 'PATCH',
          body: {
            lifecycleStatus: payload.lifecycleStatus,
          },
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return { data: result.data as TrackSummary };
      },
      invalidatesTags: (_result, _error, payload) => [
        'Track',
        { type: 'Track', id: payload.trackId },
      ],
    }),
  }),
});

export const {
  useGetCatalogTracksQuery,
  useGetTrackByIdQuery,
  useCreateTrackMutation,
  useUpdateTrackLifecycleMutation,
} = tracksApi;

