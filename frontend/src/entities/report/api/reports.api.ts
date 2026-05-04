import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { ReportRecord } from '@/entities/report/model/report.types';

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getReports: builder.query<ReportRecord[], void>({
      query: () => '/api/reports',
      transformResponse: (response: ApiEnvelope<ReportRecord[]>) => response.data,
      providesTags: ['Report'],
    }),
    createReport: builder.mutation<
      ReportRecord,
      { targetType: string; targetId: string; reason: string }
    >({
      query: (body) => ({ url: '/api/reports', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<ReportRecord>) => response.data,
      invalidatesTags: ['Report'],
    }),
    updateReportStatus: builder.mutation<
      ReportRecord,
      { reportId: string; status: ReportRecord['status'] }
    >({
      query: ({ reportId, status }) => ({
        url: `/api/reports/${encodeURIComponent(reportId)}`,
        method: 'PATCH',
        body: { status },
      }),
      transformResponse: (response: ApiEnvelope<ReportRecord>) => response.data,
      invalidatesTags: ['Report'],
    }),
  }),
});

export const {
  useCreateReportMutation,
  useGetReportsQuery,
  useUpdateReportStatusMutation,
} = reportsApi;
