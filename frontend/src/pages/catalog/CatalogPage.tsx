import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  IoFilter as FiFilter,
  IoGrid as FiColumns,
  IoGrid as FiGrid,
  IoList as FiList,
  IoRefresh as FiRefreshCw,
} from 'react-icons/io5';
import { useSearchParams } from 'react-router-dom';
import { useGetGenresQuery } from '@/entities/genre/api/genres.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import type { CatalogSort, CatalogTracksParams, TrackSummary } from '@/entities/track/model/track.types';
import { TrackQuickViewModal } from '@/features/catalog/quick-view/ui/TrackQuickViewModal';
import { Drawer } from '@/shared/ui/drawer/Drawer';
import { Input } from '@/shared/ui/input/Input';
import { Select } from '@/shared/ui/select/Select';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList, type TrackViewMode } from '@/widgets/track-list/ui/TrackList';

const CATALOG_VIEW_MODE_STORAGE_KEY = 'catalog:view-mode';

type LocalCatalogFilters = {
  q: string;
  genre: string;
  sort: CatalogSort;
  periodDays: string;
  producerName: string;
  bpmMin: string;
  bpmMax: string;
  key: string;
  priceMin: string;
  priceMax: string;
  uploadedFrom: string;
  uploadedTo: string;
};

const defaultFilters: LocalCatalogFilters = {
  q: '',
  genre: '',
  sort: 'newest',
  periodDays: '',
  producerName: '',
  bpmMin: '',
  bpmMax: '',
  key: '',
  priceMin: '',
  priceMax: '',
  uploadedFrom: '',
  uploadedTo: '',
};

const isTrackViewMode = (value: string | null): value is TrackViewMode =>
  value === 'cards' || value === 'list' || value === 'table';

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

const parseCatalogSort = (value: string | null): CatalogSort => {
  if (value === 'popular' || value === 'price_asc' || value === 'price_desc' || value === 'newest' || value === 'period') {
    return value;
  }

  return 'newest';
};

const parseInitialFilters = (params: URLSearchParams): LocalCatalogFilters => ({
  q: params.get('q') ?? defaultFilters.q,
  genre: params.get('genre') ?? defaultFilters.genre,
  sort: parseCatalogSort(params.get('sort')),
  periodDays: params.get('periodDays') ?? defaultFilters.periodDays,
  producerName: params.get('producer') ?? defaultFilters.producerName,
  bpmMin: params.get('bpmMin') ?? defaultFilters.bpmMin,
  bpmMax: params.get('bpmMax') ?? defaultFilters.bpmMax,
  key: params.get('key') ?? defaultFilters.key,
  priceMin: params.get('priceMin') ?? defaultFilters.priceMin,
  priceMax: params.get('priceMax') ?? defaultFilters.priceMax,
  uploadedFrom: params.get('uploadedFrom') ?? defaultFilters.uploadedFrom,
  uploadedTo: params.get('uploadedTo') ?? defaultFilters.uploadedTo,
});

const parseNumberFilter = (value: string): number | undefined => {
  if (value.trim() === '') {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const buildApiFilters = (filters: LocalCatalogFilters, page: number): CatalogTracksParams => ({
  page,
  pageSize: 24,
  q: filters.q || undefined,
  genre: filters.genre || undefined,
  sort: filters.sort,
  periodDays: parseNumberFilter(filters.periodDays),
  producerName: filters.producerName || undefined,
  uploadedFrom: filters.uploadedFrom || undefined,
  uploadedTo: filters.uploadedTo || undefined,
  bpmMin: parseNumberFilter(filters.bpmMin),
  bpmMax: parseNumberFilter(filters.bpmMax),
  keyQuery: filters.key || undefined,
  priceMin: parseNumberFilter(filters.priceMin),
  priceMax: parseNumberFilter(filters.priceMax),
});

const sortLabelByValue: Record<CatalogSort, string> = {
  newest: 'Сначала новые',
  popular: 'Популярные',
  price_asc: 'Цена ↑',
  price_desc: 'Цена ↓',
  period: 'За период',
};

export const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<TrackViewMode>(getInitialViewMode);
  const [quickViewTrack, setQuickViewTrack] = useState<TrackSummary | null>(null);
  const [filters, setFilters] = useState<LocalCatalogFilters>(parseInitialFilters(searchParams));
  const [draftFilters, setDraftFilters] = useState<LocalCatalogFilters>(parseInitialFilters(searchParams));
  const [currentPage, setCurrentPage] = useState(1);

  const apiFilters = useMemo(() => buildApiFilters(filters, currentPage), [currentPage, filters]);

  const catalogQuery = useGetCatalogTracksQuery(apiFilters);
  const genresQuery = useGetGenresQuery();
  const tracks = catalogQuery.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((catalogQuery.data?.total ?? 0) / (catalogQuery.data?.pageSize ?? 1)));

  const genreOptions = useMemo(() => {
    if (genresQuery.data && genresQuery.data.length > 0) {
      return genresQuery.data.map((genre) => genre.name);
    }

    const firstPageGenres = catalogQuery.data?.items.flatMap((track) => track.genres) ?? [];
    return Array.from(new Set(firstPageGenres));
  }, [catalogQuery.data?.items, genresQuery.data]);

  const activeFilterTags = useMemo(() => {
    const tags: string[] = [];

    if (filters.q) tags.push(`Поиск: ${filters.q}`);
    if (filters.genre) tags.push(`Жанр: ${filters.genre}`);
    if (filters.periodDays) tags.push(`Период: ${filters.periodDays} дн.`);
    if (filters.producerName) tags.push(`Продюсер: ${filters.producerName}`);
    if (filters.bpmMin) tags.push(`BPM от ${filters.bpmMin}`);
    if (filters.bpmMax) tags.push(`BPM до ${filters.bpmMax}`);
    if (filters.key) tags.push(`Ключ: ${filters.key}`);
    if (filters.priceMin) tags.push(`Цена от ${filters.priceMin}`);
    if (filters.priceMax) tags.push(`Цена до ${filters.priceMax}`);
    if (filters.uploadedFrom) tags.push(`С даты: ${filters.uploadedFrom}`);
    if (filters.uploadedTo) tags.push(`До даты: ${filters.uploadedTo}`);
    if (filters.sort !== 'newest') tags.push(`Сортировка: ${sortLabelByValue[filters.sort]}`);

    return tags;
  }, [filters]);

  useEffect(() => {
    const next = new URLSearchParams();

    if (filters.q) next.set('q', filters.q);
    if (filters.genre) next.set('genre', filters.genre);
    if (filters.sort !== 'newest') next.set('sort', filters.sort);
    if (filters.periodDays) next.set('periodDays', filters.periodDays);
    if (filters.producerName) next.set('producer', filters.producerName);
    if (filters.bpmMin) next.set('bpmMin', filters.bpmMin);
    if (filters.bpmMax) next.set('bpmMax', filters.bpmMax);
    if (filters.key) next.set('key', filters.key);
    if (filters.priceMin) next.set('priceMin', filters.priceMin);
    if (filters.priceMax) next.set('priceMax', filters.priceMax);
    if (filters.uploadedFrom) next.set('uploadedFrom', filters.uploadedFrom);
    if (filters.uploadedTo) next.set('uploadedTo', filters.uploadedTo);

    setSearchParams(next, { replace: true });
  }, [filters, setSearchParams]);

  const handleViewModeChange = useCallback((mode: TrackViewMode) => {
    setViewMode(mode);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CATALOG_VIEW_MODE_STORAGE_KEY, mode);
    }
  }, []);

  const handleApplyFilters = () => {
    setFilters(draftFilters);
    setCurrentPage(1);
    setIsFiltersOpen(false);
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
    setDraftFilters(defaultFilters);
    setCurrentPage(1);
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Каталог треков</h1>
        <p className='page__subtitle'>
          Гибкий просмотр с фильтрами по жанру, BPM, ключу, цене, дате загрузки и имени продюсера.
        </p>
      </header>

      <section className='catalog-toolbar panel'>
        <div className='catalog-toolbar__controls'>
          <Input
            label='Поиск'
            placeholder='Название, продюсер, тег...'
            value={draftFilters.q}
            onChange={(event) => setDraftFilters((prev) => ({ ...prev, q: event.target.value }))}
          />

          <Select
            label='Сортировка'
            value={draftFilters.sort}
            options={[
              { label: 'Сначала новые', value: 'newest' },
              { label: 'Популярные', value: 'popular' },
              { label: 'Цена ↑', value: 'price_asc' },
              { label: 'Цена ↓', value: 'price_desc' },
              { label: 'За период', value: 'period' },
            ]}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, sort: event.target.value as CatalogSort }))
            }
          />

          <div className='catalog-toolbar__action-row'>
            <Button
              type='button'
              variant='ghost'
              startIcon={<FiFilter aria-hidden='true' />}
              onClick={() => setIsFiltersOpen(true)}
            >
              Фильтры
            </Button>

            <Button
              type='button'
              variant='ghost'
              startIcon={<FiRefreshCw aria-hidden='true' />}
              onClick={resetFilters}
            >
              Сбросить
            </Button>

            <Button type='button' className='catalog-toolbar__apply' onClick={handleApplyFilters}>
              Применить
            </Button>
          </div>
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

      {activeFilterTags.length > 0 ? (
        <section className='active-filters panel'>
          <div className='active-filters__list'>
            {activeFilterTags.map((tag) => (
              <span key={tag} className='track-meta-pill'>
                {tag}
              </span>
            ))}
          </div>
          <span className='page__subtitle'>Найдено: {catalogQuery.data?.total ?? 0}</span>
        </section>
      ) : null}

      {catalogQuery.isLoading ? <LoadingState /> : null}

      {catalogQuery.isError ? (
        <ErrorState
          message='Ошибка загрузки каталога'
          onRetry={() => {
            void catalogQuery.refetch();
          }}
        />
      ) : null}

      {!catalogQuery.isLoading && !catalogQuery.isError && tracks.length === 0 ? (
        <EmptyState
          title='Ничего не найдено'
          description='Попробуйте изменить запрос, сортировку или расширенные фильтры.'
        />
      ) : null}

      {tracks.length ? (
        <>
          <TrackList tracks={tracks} viewMode={viewMode} onOpenQuickView={(track) => setQuickViewTrack(track)} />
          <section className='panel row'>
            <span className='page__subtitle'>
              Страница {currentPage} из {totalPages}
            </span>
            <div className='row'>
              <Button type='button' variant='ghost' onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}>
                Назад
              </Button>
              <Button type='button' variant='ghost' onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}>
                Вперед
              </Button>
            </div>
          </section>
        </>
      ) : null}

      <Drawer isOpen={isFiltersOpen} onClose={() => setIsFiltersOpen(false)} title='Расширенные фильтры'>
        <div className='grid'>
          <Input
            label='Имя продюсера'
            placeholder='Например: gzdeww'
            value={draftFilters.producerName}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, producerName: event.target.value }))
            }
          />

          <Select
            label='Жанр'
            value={draftFilters.genre}
            options={[
              { label: 'Все жанры', value: '' },
              ...genreOptions.map((genre) => ({ label: genre, value: genre })),
            ]}
            onChange={(event) => setDraftFilters((prev) => ({ ...prev, genre: event.target.value }))}
          />

          <Input
            label='Период (дней)'
            type='number'
            value={draftFilters.periodDays}
            onChange={(event) => setDraftFilters((prev) => ({ ...prev, periodDays: event.target.value }))}
          />

          <div className='catalog-drawer-grid'>
            <Input
              label='BPM от'
              type='number'
              value={draftFilters.bpmMin}
              onChange={(event) => setDraftFilters((prev) => ({ ...prev, bpmMin: event.target.value }))}
            />
            <Input
              label='BPM до'
              type='number'
              value={draftFilters.bpmMax}
              onChange={(event) => setDraftFilters((prev) => ({ ...prev, bpmMax: event.target.value }))}
            />
          </div>

          <Input
            label='Тональность (Key)'
            placeholder='Например F#m'
            value={draftFilters.key}
            onChange={(event) => setDraftFilters((prev) => ({ ...prev, key: event.target.value }))}
          />

          <div className='catalog-drawer-grid'>
            <Input
              label='Цена Basic от'
              type='number'
              value={draftFilters.priceMin}
              onChange={(event) => setDraftFilters((prev) => ({ ...prev, priceMin: event.target.value }))}
            />
            <Input
              label='Цена Basic до'
              type='number'
              value={draftFilters.priceMax}
              onChange={(event) => setDraftFilters((prev) => ({ ...prev, priceMax: event.target.value }))}
            />
          </div>

          <div className='catalog-drawer-grid'>
            <Input
              label='Дата загрузки от'
              type='date'
              value={draftFilters.uploadedFrom}
              onChange={(event) =>
                setDraftFilters((prev) => ({ ...prev, uploadedFrom: event.target.value }))
              }
            />
            <Input
              label='Дата загрузки до'
              type='date'
              value={draftFilters.uploadedTo}
              onChange={(event) =>
                setDraftFilters((prev) => ({ ...prev, uploadedTo: event.target.value }))
              }
            />
          </div>

          <div className='row'>
            <Button type='button' onClick={handleApplyFilters}>
              Применить
            </Button>
            <Button type='button' variant='ghost' onClick={resetFilters}>
              Сбросить
            </Button>
          </div>
        </div>
      </Drawer>

      <TrackQuickViewModal track={quickViewTrack} onClose={() => setQuickViewTrack(null)} />
    </main>
  );
};
