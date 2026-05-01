import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { env } from '@/shared/config/env';
import {
  createLocalTrackFromUpload,
  getLocalCatalog,
  getLocalTrackById,
  hasLocalUploadedPreviewHash,
  updateLocalTrackLifecycle,
} from '@/entities/track/api/localCatalog';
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

type BackendTrack = Omit<TrackSummary, 'likes' | 'isPublished' | 'isArchived' | 'album'> & {
  likesCount?: number;
  purchasesCount?: number;
};

interface FileUploadResponse {
  id: string;
  fileName: string;
  size: number;
  contentType: string;
}

const unwrap = <T>(result: unknown): T => (result as ApiEnvelope<T>).data;

const duplicateFileError = {
  status: 409,
  data: {
    code: 'CONFLICT_ERROR',
    message: 'Такой аудиофайл уже загружен на платформу.',
    details: null,
  },
} as FetchBaseQueryError;

const resolveBackendAssetUrl = (url: string) => {
  if (!url || /^(https?:|blob:|data:)/i.test(url) || url.startsWith('/audio/') || url.startsWith('/covers/')) {
    return url;
  }

  if (url.startsWith('/api/')) {
    const baseUrl = env.apiBaseUrl.replace(/\/+$/, '');
    return `${baseUrl}${url}`;
  }

  return url;
};

const enrich = (track: BackendTrack): TrackSummary => ({
  ...track,
  previewUrl: resolveBackendAssetUrl(track.previewUrl),
  likes: track.likesCount ?? 0,
  isPublished: track.lifecycleStatus === 'PUBLISHED',
  isArchived: track.lifecycleStatus === 'ARCHIVED',
  album: undefined,
  coverUrl: track.coverUrl ? resolveBackendAssetUrl(track.coverUrl) : undefined,
});

const shouldUseLocalMock = env.useLocalData && import.meta.env.DEV;

const toHex = (buffer: ArrayBuffer) => {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

const calculateFileHash = async (file: File) => {
  if (!globalThis.crypto?.subtle) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let hash = 2166136261;
    for (let index = 0; index < bytes.length; index += 1) {
      hash ^= bytes[index] ?? 0;
      hash = Math.imul(hash, 16777619);
    }
    return `fallback-${hash.toString(16).padStart(8, '0')}`;
  }

  const buffer = await file.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
  return toHex(digest);
};

const toFormData = (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return formData;
};

const toFetchBaseQueryError = (error: unknown): FetchBaseQueryError => {
  if (error && typeof error === 'object' && 'status' in error) {
    return error as FetchBaseQueryError;
  }

  return {
    status: 'CUSTOM_ERROR',
    error: error instanceof Error ? error.message : 'Upload failed',
  } as FetchBaseQueryError;
};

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
        const previewFileHashPromise = calculateFileHash(payload.previewFile);

        if (shouldUseLocalMock) {
          const previewFileHash = await previewFileHashPromise;

          if (hasLocalUploadedPreviewHash(previewFileHash)) {
            return { error: duplicateFileError };
          }

          const track = createLocalTrackFromUpload(payload, {
            producerDisplayName: 'local.producer',
            publishNow: payload.publishNow ?? true,
            previewFileHash,
          });
          return { data: { id: track.id, lifecycleStatus: track.lifecycleStatus } };
        }

        const uploadFile = async (file: File) => {
          const uploadResult = await baseQuery({
            url: '/api/files/upload',
            method: 'POST',
            body: toFormData(file),
          });

          if (uploadResult.error) {
            throw uploadResult.error;
          }

          return unwrap<FileUploadResponse>(uploadResult.data);
        };

        let previewFileHash: string;
        let previewUpload: FileUploadResponse;
        let stemsUpload: FileUploadResponse | undefined;
        let coverUpload: FileUploadResponse | undefined;
        try {
          [previewFileHash, previewUpload, stemsUpload, coverUpload] = await Promise.all([
            previewFileHashPromise,
            uploadFile(payload.previewFile),
            payload.stemsArchive ? uploadFile(payload.stemsArchive) : Promise.resolve(undefined),
            payload.coverFile ? uploadFile(payload.coverFile) : Promise.resolve(undefined),
          ]);
        } catch (error) {
          return { error: toFetchBaseQueryError(error) };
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
            previewObjectId: previewUpload.id,
            previewSha256: previewFileHash,
            stemsObjectId: stemsUpload?.id,
            coverObjectId: coverUpload?.id,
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
