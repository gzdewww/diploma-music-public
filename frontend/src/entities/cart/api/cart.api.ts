import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';
import type { TargetBuyerQueryArg } from '@/shared/api/targetBuyerQuery';
import type { CartItem } from '@/entities/cart/model/cart.types';

export const cartApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query<CartItem[], TargetBuyerQueryArg | void>({
      query: (arg) => buildTargetBuyerQuery('/api/cart', arg),
      transformResponse: (response: ApiEnvelope<CartItem[]>) => response.data,
    }),
    addCartItem: builder.mutation<CartItem, CartItem>({
      query: (body) => ({ url: '/api/cart/items', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<CartItem>) => response.data,
      invalidatesTags: ['Track'],
    }),
  }),
});

export const { useGetCartQuery, useAddCartItemMutation } = cartApi;
