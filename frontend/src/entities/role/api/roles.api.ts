import { baseApi } from '@/shared/api/baseApi';
import type { RoleDto } from '@/entities/role/model/role.types';

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query<RoleDto[], void>({
      query: () => ({ url: '/roles' }),
      providesTags: ['Role'],
    }),
  }),
});

export const { useGetRolesQuery } = rolesApi;
