import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';
import type { CartItem } from '@/entities/cart/model/cart.types';

export const cartApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query<CartItem[], string>({
      query: (buyerId) => `/api/cart?buyerId=${buyerId}`,
      transformResponse: (response: ApiEnvelope<CartItem[]>) => response.data,
    }),
    addCartItem: builder.mutation<CartItem, CartItem>({
      query: (body) => ({ url: '/api/cart/items', method: 'POST', body }),
      transformResponse: (response: ApiEnvelope<CartItem>) => response.data,
      invalidatesTags: ['Track'],
    }),
  }),
});
