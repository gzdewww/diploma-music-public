import { useMemo, useState } from 'react';
import { IoSearch as FiSearch } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { Input } from '@/shared/ui/input/Input';
import { Modal } from '@/shared/ui/modal/Modal';

interface GlobalSearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSearchOverlay = ({ isOpen, onClose }: GlobalSearchOverlayProps) => {
  const [query, setQuery] = useState('');

  const resultsQuery = useGetCatalogTracksQuery(
    { page: 1, pageSize: 8, q: query, sort: 'popular' },
    { skip: !isOpen || query.trim().length < 2 },
  );

  const hasResults = useMemo(
    () => (resultsQuery.data?.items.length ?? 0) > 0,
    [resultsQuery.data?.items.length],
  );

  return (
    <Modal isOpen={isOpen} onClose={() => { setQuery(''); onClose(); }} title='Глобальный поиск'>
      <div className='grid'>
        <Input
          autoFocus
          label='Поиск'
          placeholder='Треки, теги, продюсеры'
          hint='Минимум 2 символа.'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        {query.trim().length < 2 ? (
          <p className='page__subtitle'>Введите минимум 2 символа для поиска.</p>
        ) : null}

        {resultsQuery.isLoading ? <p className='page__subtitle'>Ищем результаты...</p> : null}
        {resultsQuery.isError ? <p className='page__subtitle'>Ошибка поиска.</p> : null}

        {hasResults ? (
          <div className='search-results'>
            {resultsQuery.data?.items.map((track) => (
              <Link
                key={track.id}
                className='search-result'
                to={`/tracks/${track.id}`}
                onClick={() => { setQuery(''); onClose(); }}
              >
                <div>
                  <strong>{track.title}</strong>
                  <div className='page__subtitle'>
                    {track.producerDisplayName} • {track.bpm} BPM
                  </div>
                </div>
                <span>{track.prices.basic} ток.</span>
              </Link>
            ))}
          </div>
        ) : null}

        {query.trim().length >= 2 && !resultsQuery.isLoading && !hasResults ? (
          <p className='page__subtitle'>Совпадения не найдены.</p>
        ) : null}

        <Link
          className='button button--ghost'
          to={`/catalog?q=${encodeURIComponent(query)}`}
          onClick={() => { setQuery(''); onClose(); }}
        >
          <span className='button__content'>
            <span className='button__icon'>
              <FiSearch aria-hidden='true' />
            </span>
            <span className='button__label'>Открыть полный каталог</span>
          </span>
        </Link>
      </div>
    </Modal>
  );
};



