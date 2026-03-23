import { baseApi } from '@/shared/api/baseApi';
import type { GenreDto } from '@/entities/genre/model/genre.types';

export const genresApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getGenres: builder.query<GenreDto[], void>({
      query: () => ({ url: '/genres' }),
      providesTags: ['Genre'],
    }),
  }),
});

export const { useGetGenresQuery } = genresApi;
