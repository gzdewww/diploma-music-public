import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { LicenseRecord } from '@/entities/license/model/license.types';

export const licensesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLicenses: builder.query<LicenseRecord[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/licenses', arg),
      transformResponse: (response: ApiEnvelope<LicenseRecord[]>) => response.data,
    }),
  }),
});

export const { useGetLicensesQuery } = licensesApi;
