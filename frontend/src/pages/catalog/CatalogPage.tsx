import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { FiColumns, FiGrid, FiList } from 'react-icons/fi';
import { useGetGenresQuery } from '@/entities/genre/api/genres.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import type { CatalogTracksParams } from '@/entities/track/model/track.types';
import { CatalogFilters } from '@/features/catalog/filter/ui/CatalogFilters';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList, type TrackViewMode } from '@/widgets/track-list/ui/TrackList';

const CATALOG_VIEW_MODE_STORAGE_KEY = 'catalog:view-mode';

const isTrackViewMode = (value: string | null): value is TrackViewMode => {
  return value === 'cards' || value === 'list' || value === 'table';
};

const getInitialViewMode = (): TrackViewMode => {
  if (typeof window === 'undefined') {
    return 'cards';
  }

  const saved = window.localStorage.getItem(CATALOG_VIEW_MODE_STORAGE_KEY);
  return isTrackViewMode(saved) ? saved : 'cards';
};

const viewModeOptions: Array<{ value: TrackViewMode; label: string; icon: ReactNode }> = [
  { value: 'cards', label: 'Карточки', icon: <FiGrid aria-hidden='true' /> },
  { value: 'list', label: 'Список', icon: <FiList aria-hidden='true' /> },
  { value: 'table', label: 'Таблица', icon: <FiColumns aria-hidden='true' /> },
];

export const CatalogPage = () => {
  const [filters, setFilters] = useState<CatalogTracksParams>({
    page: 1,
    pageSize: 12,
    sort: 'newest',
  });
  const [viewMode, setViewMode] = useState<TrackViewMode>(getInitialViewMode);

  const catalogQuery = useGetCatalogTracksQuery(filters);
  const genresQuery = useGetGenresQuery();

  const genreNames = useMemo(() => {
    if (genresQuery.data && genresQuery.data.length > 0) {
      return genresQuery.data.map((genre) => genre.name);
    }

    const firstPageGenres = catalogQuery.data?.items.flatMap((track) => track.genres) ?? [];
    return Array.from(new Set(firstPageGenres));
  }, [catalogQuery.data?.items, genresQuery.data]);

  const handleViewModeChange = useCallback((mode: TrackViewMode) => {
    setViewMode(mode);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CATALOG_VIEW_MODE_STORAGE_KEY, mode);
    }
  }, []);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Каталог треков</h1>
        <p className='page__subtitle'>
          P0: поиск, фильтры, базовая сортировка и прослушивание превью.
        </p>
      </header>

      <section className='catalog-toolbar'>
        <div className='catalog-toolbar__copy'>
          <strong>Вид каталога</strong>
          <span className='page__subtitle'>
            Выбирайте формат под задачу: быстрый обзор, лента или сравнение в таблице.
          </span>
        </div>

        <div className='catalog-view-switch' role='group' aria-label='Режим отображения каталога'>
          {viewModeOptions.map((option) => (
            <Button
              key={option.value}
              type='button'
              variant='ghost'
              startIcon={option.icon}
              className={cn(
                'catalog-view-switch__button',
                viewMode === option.value && 'catalog-view-switch__button--active',
              )}
              aria-pressed={viewMode === option.value}
              onClick={() => handleViewModeChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </section>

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

      {catalogQuery.data?.items.length ? (
        <TrackList tracks={catalogQuery.data.items} viewMode={viewMode} />
      ) : null}
    </main>
  );
};
