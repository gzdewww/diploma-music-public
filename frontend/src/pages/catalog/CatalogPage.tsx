import { useMemo, useState } from 'react';
import { useGetGenresQuery } from '@/entities/genre/api/genres.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import type { CatalogTracksParams } from '@/entities/track/model/track.types';
import { CatalogFilters } from '@/features/catalog/filter/ui/CatalogFilters';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';

export const CatalogPage = () => {
  const [filters, setFilters] = useState<CatalogTracksParams>({
    page: 1,
    pageSize: 12,
    sort: 'newest',
  });

  const catalogQuery = useGetCatalogTracksQuery(filters);
  const genresQuery = useGetGenresQuery();

  const genreNames = useMemo(() => {
    if (genresQuery.data && genresQuery.data.length > 0) {
      return genresQuery.data.map((genre) => genre.name);
    }

    const firstPageGenres = catalogQuery.data?.items.flatMap((track) => track.genres) ?? [];
    return Array.from(new Set(firstPageGenres));
  }, [catalogQuery.data?.items, genresQuery.data]);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Каталог треков</h1>
        <p className='page__subtitle'>
          P0: поиск, фильтры, базовая сортировка и прослушивание превью.
        </p>
      </header>

      <CatalogFilters value={filters} onChange={setFilters} genres={genreNames} />

      {catalogQuery.isLoading ? <LoadingState /> : null}

      {catalogQuery.isError ? (
        <ErrorState
          message='Ошибка загрузки каталога'
          onRetry={() => {
            void catalogQuery.refetch();
          }}
        />
      ) : null}

      {!catalogQuery.isLoading && !catalogQuery.isError && catalogQuery.data?.items.length === 0 ? (
        <EmptyState
          title='Ничего не найдено'
          description='Попробуйте изменить запрос или фильтры.'
        />
      ) : null}

      {catalogQuery.data?.items.length ? <TrackList tracks={catalogQuery.data.items} /> : null}
    </main>
  );
};
