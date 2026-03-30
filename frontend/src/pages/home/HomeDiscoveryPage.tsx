import { useMemo, useState } from 'react';
import { FiArrowRight, FiSearch } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectFollowedProducerNames } from '@/entities/subscription/model/subscription.selectors';
import { Input } from '@/shared/ui/input/Input';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';

export const HomeDiscoveryPage = () => {
  const [query, setQuery] = useState('');
  const followedProducerNames = useAppSelector(selectFollowedProducerNames);

  const trendingQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 12, sort: 'popular' });
  const newQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 12, sort: 'newest' });
  const followedQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' }, { skip: followedProducerNames.length === 0 });
  const liveSearchQuery = useGetCatalogTracksQuery(
    { page: 1, pageSize: 8, q: query, sort: 'popular' },
    { skip: query.trim().length < 2 },
  );

  const genreHighlights = useMemo(() => {
    const source = trendingQuery.data?.items ?? [];
    const map = new Map<string, number>();

    source.forEach((track) => {
      track.genres.forEach((genre) => {
        map.set(genre, (map.get(genre) ?? 0) + 1);
      });
    });

    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [trendingQuery.data?.items]);

  const followedTracks = useMemo(() => {
    const source = followedQuery.data?.items ?? [];
    const followedSet = new Set(followedProducerNames);
    return source.filter((track) => followedSet.has(track.producerDisplayName)).slice(0, 12);
  }, [followedProducerNames, followedQuery.data?.items]);

  return (
    <main className='page'>
      <section className='discovery-hero panel'>
        <div className='discovery-hero__copy'>
          <span className='badge badge--overline'>Музыкальная платформа</span>
          <h1 className='page__title page__title--hero'>Найдите бит, лицензируйте и запускайте релиз быстрее</h1>
          <p className='page__subtitle page__subtitle--hero'>
            Discovery-first опыт: быстрый поиск, свежие подборки и мгновенный переход к покупке.
          </p>
        </div>

        <div className='discovery-hero__actions'>
          <Input
            aria-label='Быстрый поиск треков и продюсеров'
            placeholder='Поиск по трекам, тегам, продюсерам...'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className='row'>
            <Link className='button button--primary' to='/catalog'>
              <span className='button__content'>
                <span className='button__icon'>
                  <FiSearch aria-hidden='true' />
                </span>
                <span className='button__label'>Открыть каталог</span>
              </span>
            </Link>
            <Link className='button button--ghost' to='/producers'>
              <span className='button__content'>
                <span className='button__label'>Исследовать продюсеров</span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      {query.trim().length >= 2 ? (
        <section className='page-section'>
          <div className='page-section__header row row--between'>
            <h2 className='page-section__title page-section__title--display'>Быстрые результаты</h2>
            <Link className='page-section__action' to={`/catalog?q=${encodeURIComponent(query)}`}>
              В полный каталог <FiArrowRight aria-hidden='true' />
            </Link>
          </div>

          {liveSearchQuery.isLoading ? <LoadingState message='Ищем совпадения...' /> : null}
          {liveSearchQuery.isError ? <ErrorState message='Не удалось выполнить поиск.' /> : null}
          {liveSearchQuery.data?.items.length ? <TrackList tracks={liveSearchQuery.data.items} /> : null}
          {!liveSearchQuery.isLoading && liveSearchQuery.data?.items.length === 0 ? (
            <EmptyState title='По запросу ничего не найдено' />
          ) : null}
        </section>
      ) : null}

      <section className='page-section'>
        <div className='page-section__header row row--between'>
          <h2 className='page-section__title page-section__title--display'>В тренде</h2>
          <Link className='page-section__action' to='/catalog?sort=popular'>Смотреть все</Link>
        </div>

        {trendingQuery.isLoading ? <LoadingState /> : null}
        {trendingQuery.isError ? <ErrorState message='Не удалось загрузить раздел «В тренде».' /> : null}
        {trendingQuery.data?.items.length ? <TrackList tracks={trendingQuery.data.items} /> : null}
      </section>

      <section className='page-section'>
        <div className='page-section__header row row--between'>
          <h2 className='page-section__title page-section__title--display'>Новые поступления</h2>
          <Link className='page-section__action' to='/catalog?sort=newest'>Смотреть все</Link>
        </div>

        {newQuery.isLoading ? <LoadingState /> : null}
        {newQuery.isError ? <ErrorState message='Не удалось загрузить новинки.' /> : null}
        {newQuery.data?.items.length ? <TrackList tracks={newQuery.data.items} /> : null}
      </section>

      <section className='page-section'>
        <div className='page-section__header row row--between'>
          <h2 className='page-section__title page-section__title--display'>От подписок</h2>
          <Link className='page-section__action' to='/producers'>Управлять подписками</Link>
        </div>

        {followedProducerNames.length === 0 ? (
          <EmptyState
            title='Подписок пока нет'
            description='Подпишитесь на продюсеров, чтобы видеть их новые треки в Discovery.'
          />
        ) : null}

        {followedProducerNames.length > 0 && followedQuery.isLoading ? <LoadingState message='Загружаем треки подписок...' /> : null}

        {followedProducerNames.length > 0 && followedQuery.isError ? (
          <ErrorState message='Не удалось загрузить раздел подписок.' />
        ) : null}

        {followedProducerNames.length > 0 && followedTracks.length > 0 ? <TrackList tracks={followedTracks} /> : null}

        {followedProducerNames.length > 0 && !followedQuery.isLoading && followedTracks.length === 0 ? (
          <EmptyState title='Новых треков от подписок пока нет' />
        ) : null}
      </section>

      <section className='page-section panel'>
        <div className='page-section__header row row--between'>
          <h2 className='page-section__title page-section__title--display'>По жанрам</h2>
          <Link className='page-section__action' to='/catalog'>Перейти в каталог</Link>
        </div>
        <div className='genre-cloud'>
          {genreHighlights.map(([genre, count]) => (
            <Link key={genre} className='genre-chip' to={`/catalog?genre=${encodeURIComponent(genre)}`}>
              {genre} <span>{count}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
};


