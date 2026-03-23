import { useMemo } from 'react';
import type { CatalogTracksParams } from '@/entities/track/model/track.types';
import { Input } from '@/shared/ui/input/Input';
import { Select } from '@/shared/ui/select/Select';

interface CatalogFiltersProps {
  value: CatalogTracksParams;
  onChange: (value: CatalogTracksParams) => void;
  genres: string[];
}

export const CatalogFilters = ({ value, onChange, genres }: CatalogFiltersProps) => {
  const genreOptions = useMemo(
    () => [{ label: 'Все жанры', value: '' }, ...genres.map((g) => ({ label: g, value: g }))],
    [genres],
  );

  return (
    <section className='panel grid' style={{ marginBottom: '16px' }}>
      <div className='row' style={{ flexWrap: 'wrap' }}>
        <Input
          label='Поиск по названию'
          placeholder='Введите название трека'
          value={value.q ?? ''}
          onChange={(event) => onChange({ ...value, q: event.target.value, page: 1 })}
        />

        <Select
          label='Жанр'
          value={value.genre ?? ''}
          options={genreOptions}
          onChange={(event) => onChange({ ...value, genre: event.target.value || undefined, page: 1 })}
        />

        <Select
          label='Сортировка'
          value={value.sort ?? 'newest'}
          options={[
            { label: 'Сначала новые', value: 'newest' },
            { label: 'Популярные', value: 'popular' },
            { label: 'Цена ↑', value: 'price_asc' },
            { label: 'Цена ↓', value: 'price_desc' },
          ]}
          onChange={(event) =>
            onChange({
              ...value,
              sort: event.target.value as CatalogTracksParams['sort'],
              page: 1,
            })
          }
        />
      </div>
    </section>
  );
};
