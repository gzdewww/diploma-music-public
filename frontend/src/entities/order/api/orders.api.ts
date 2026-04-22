import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { PurchaseOrder } from '@/entities/order/model/order.types';

export type CheckoutProducerCreditPayload = { producerId: string; amount: number; note?: string };
export type CheckoutPayload = {
  buyerId: string;
  total: number;
  producerCredits?: CheckoutProducerCreditPayload[];
};

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    checkout: builder.mutation<PurchaseOrder, CheckoutPayload>({
      query: (body) => ({ url: '/api/orders/checkout', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<PurchaseOrder>) => response.data,
    }),
    getOrders: builder.query<PurchaseOrder[], string>({
      query: (buyerId) => `/api/orders?buyerId=${buyerId}`,
      transformResponse: (response: ApiEnvelope<PurchaseOrder[]>) => response.data,
    }),
  }),
});

export const { useCheckoutMutation, useGetOrdersQuery } = ordersApi;
