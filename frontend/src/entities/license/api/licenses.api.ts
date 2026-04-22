import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { LicenseRecord } from '@/entities/license/model/license.types';

export const licensesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLicenses: builder.query<LicenseRecord[], string>({
      query: (buyerId) => `/api/licenses?buyerId=${buyerId}`,
      transformResponse: (response: ApiEnvelope<LicenseRecord[]>) => response.data,
    }),
  }),
});
