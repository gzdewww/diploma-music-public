import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { PurchaseOrder } from '@/entities/order/model/order.types';

export type CheckoutProducerCreditPayload = { producerId: string; amount: number; note?: string };
export type CheckoutPayload = {
  targetBuyerId: string;
  total: number;
  producerCredits?: CheckoutProducerCreditPayload[];
};

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    checkout: builder.mutation<PurchaseOrder, CheckoutPayload>({
      query: ({ targetBuyerId, ...rest }) => ({
        url: '/api/orders/checkout',
        method: 'POST',
        body: { buyerId: targetBuyerId, ...rest },
      }),
      transformResponse: (response: ApiEnvelope<PurchaseOrder>) => response.data,
    }),
    getOrders: builder.query<PurchaseOrder[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/orders', arg),
      transformResponse: (response: ApiEnvelope<PurchaseOrder[]>) => response.data,
    }),
  }),
});

export const { useCheckoutMutation, useGetOrdersQuery } = ordersApi;
