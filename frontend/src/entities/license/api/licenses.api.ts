import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { BackendLicenseRecord } from '@/entities/license/model/license.types';
import type { LicenseRecord } from '@/entities/order/model/order.types';

const mapLicenseRecord = (license: BackendLicenseRecord): LicenseRecord => ({
  id: license.id,
  purchaseId: license.orderId,
  issuedAt: license.issuedAt,
  buyerId: license.buyerId,
  buyerDisplayName: license.buyerDisplayName ?? '',
  producerDisplayName: license.producerDisplayName ?? '',
  trackId: license.trackId,
  trackTitle: license.trackTitle ?? 'Купленный трек',
  license: license.licenseType,
  price: Number(license.price),
  isExclusive: license.licenseType === 'EXCLUSIVE',
});

export const licensesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLicenses: builder.query<LicenseRecord[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/licenses', arg),
      transformResponse: (response: ApiEnvelope<BackendLicenseRecord[]>) => response.data.map(mapLicenseRecord),
      providesTags: ['License'],
    }),
  }),
});

export const { useGetLicensesQuery, useLazyGetLicensesQuery } = licensesApi;
