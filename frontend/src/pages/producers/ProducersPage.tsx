import { useEffect, useMemo, useState } from 'react';
import { FiUsers } from 'react-icons/fi';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectFollowedProducerNames } from '@/entities/subscription/model/subscription.selectors';
import { toggleProducerFollow } from '@/entities/subscription/model/subscription.slice';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const ProducersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const dispatch = useAppDispatch();
  const followedProducerNames = useAppSelector(selectFollowedProducerNames);
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' });

  useEffect(() => {
    const next = new URLSearchParams();

    if (query.trim()) {
      next.set('q', query.trim());
    }

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [query, searchParams, setSearchParams]);

  const producers = useMemo(() => {
    const map = new Map<string, { name: string; tracks: number; likes: number; minPrice: number }>();

    (tracksQuery.data?.items ?? []).forEach((track) => {
      const current = map.get(track.producerDisplayName) ?? {
        name: track.producerDisplayName,
        tracks: 0,
        likes: 0,
        minPrice: track.prices.basic,
      };

      current.tracks += 1;
      current.likes += track.likes;
      current.minPrice = Math.min(current.minPrice, track.prices.basic);
      map.set(track.producerDisplayName, current);
    });

    return Array.from(map.values())
      .filter((producer) => producer.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => b.likes - a.likes);
  }, [query, tracksQuery.data?.items]);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Продюсеры</h1>
        <p className='page__subtitle'>Открывайте авторов, подписывайтесь и переходите к их трекам.</p>
      </header>

      <section className='panel'>
        <Input
          aria-label='Поиск продюсеров'
          placeholder='Введите имя продюсера'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </section>

      {tracksQuery.isLoading ? <LoadingState message='Загружаем список продюсеров...' /> : null}
      {tracksQuery.isError ? <ErrorState message='Не удалось загрузить продюсеров.' /> : null}

      {!tracksQuery.isLoading && producers.length === 0 ? (
        <EmptyState title='Продюсеры не найдены' description='Попробуйте изменить поисковый запрос.' />
      ) : null}

      {producers.length > 0 ? (
        <section className='producer-grid'>
          {producers.map((producer) => {
            const isFollowed = followedProducerNames.includes(producer.name);

            return (
              <article key={producer.name} className='panel producer-card'>
                <div className='producer-card__head row'>
                  <span className='producer-card__avatar'>
                    <FiUsers aria-hidden='true' />
                  </span>
                  <div>
                    <strong>{producer.name}</strong>
                    <div className='page__subtitle'>{producer.tracks} треков в каталоге</div>
                  </div>
                </div>

                <div className='producer-card__stats'>
                  <span className='track-meta-pill'>Лайки: {producer.likes}</span>
                  <span className='track-meta-pill'>От {producer.minPrice} ток.</span>
                </div>

                <div className='row'>
                  <Button
                    type='button'
                    variant={isFollowed ? 'secondary' : 'ghost'}
                    onClick={() => dispatch(toggleProducerFollow(producer.name))}
                  >
                    {isFollowed ? 'Вы подписаны' : 'Подписаться'}
                  </Button>

                  <Link className='button button--ghost' to={`/catalog?q=${encodeURIComponent(producer.name)}`}>
                    <span className='button__content'>
                      <span className='button__label'>Смотреть треки</span>
                    </span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </main>
  );
};

