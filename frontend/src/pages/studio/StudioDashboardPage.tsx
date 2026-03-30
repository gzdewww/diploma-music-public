import { useMemo } from 'react';
import { FiBarChart2, FiDollarSign, FiTrendingUp } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { selectRevenueByProducer } from '@/entities/order/model/order.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const StudioDashboardPage = () => {
  const user = useAppSelector(selectSessionUser);
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' });
  const revenue = useAppSelector(selectRevenueByProducer(user?.displayName ?? ''));

  const myTracks = useMemo(
    () => (tracksQuery.data?.items ?? []).filter((track) => track.producerDisplayName === user?.displayName),
    [tracksQuery.data?.items, user?.displayName],
  );

  const totalLikes = useMemo(
    () => myTracks.reduce((acc, track) => acc + track.likes, 0),
    [myTracks],
  );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Студия</h1>
        <p className='page__subtitle'>Управление треками, доходом и публикациями продюсера.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <FiBarChart2 aria-hidden='true' />
          <strong className='kpi-value'>{myTracks.length}</strong>
          <span className='kpi-label'>Треков в каталоге</span>
        </article>
        <article className='panel studio-stat-card'>
          <FiTrendingUp aria-hidden='true' />
          <strong className='kpi-value'>{totalLikes}</strong>
          <span className='kpi-label'>Суммарные лайки</span>
        </article>
        <article className='panel studio-stat-card'>
          <FiDollarSign aria-hidden='true' />
          <strong className='kpi-value'>{revenue} ток.</strong>
          <span className='kpi-label'>Выручка</span>
        </article>
      </section>

      <section className='panel'>
        <div className='row row--between'>
          <strong className='section-inline-title'>Быстрые действия</strong>
        </div>
        <div className='studio-actions'>
          <Link className='button button--primary' to='/studio/upload'>
            <span className='button__content'><span className='button__label'>Загрузить трек</span></span>
          </Link>
          <Link className='button button--ghost' to='/studio/tracks'>
            <span className='button__content'><span className='button__label'>Мои треки</span></span>
          </Link>
          <Link className='button button--ghost' to='/studio/transactions'>
            <span className='button__content'><span className='button__label'>Транзакции</span></span>
          </Link>
        </div>
      </section>

      {tracksQuery.isLoading ? <LoadingState /> : null}

      {!tracksQuery.isLoading && myTracks.length === 0 ? (
        <EmptyState
          title='У вас пока нет опубликованных треков'
          description='Добавьте первый трек в studio upload и начните продажи.'
        />
      ) : null}
    </main>
  );
};


