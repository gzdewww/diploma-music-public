import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { LicenseType, CartItem } from '@/entities/cart/model/cart.types';
import type { PurchaseOrder } from '@/entities/order/model/order.types';

export type CheckoutProducerCreditPayload = { producerId: string; amount: number; note?: string };
export type CheckoutItemPayload = {
  trackId: string;
  trackTitle: string;
  producerDisplayName: string;
  licenseType: LicenseType;
  price: number;
  rights: string[];
};
export type CheckoutPayload = {
  targetBuyerId: string;
  buyerDisplayName: string;
  total: number;
  items: CheckoutItemPayload[];
  producerCredits?: CheckoutProducerCreditPayload[];
};

export type CheckoutOrderResponse = Omit<PurchaseOrder, 'buyerDisplayName' | 'items'> & {
  status?: PurchaseOrder['status'];
};

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    checkout: builder.mutation<CheckoutOrderResponse, CheckoutPayload>({
      query: ({ targetBuyerId, ...rest }) => ({
        url: '/api/orders/checkout',
        method: 'POST',
        body: { buyerId: targetBuyerId, ...rest },
      }),
      transformResponse: (response: ApiEnvelope<CheckoutOrderResponse>) => response.data,
      invalidatesTags: ['Order', 'License', 'Transaction', 'Track'],
    }),
    getOrders: builder.query<PurchaseOrder[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/orders', arg),
      transformResponse: (response: ApiEnvelope<CheckoutOrderResponse[]>) =>
        response.data.map((order) => ({
          ...order,
          buyerDisplayName: '',
          items: [] as CartItem[],
        })),
      providesTags: ['Order'],
    }),
  }),
});

export const { useCheckoutMutation, useGetOrdersQuery } = ordersApi;
