import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { ReportRecord } from '@/entities/report/model/report.types';

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getReports: builder.query<ReportRecord[], void>({
      query: () => '/api/reports',
      transformResponse: (response: ApiEnvelope<ReportRecord[]>) => response.data,
    }),
  }),
});
