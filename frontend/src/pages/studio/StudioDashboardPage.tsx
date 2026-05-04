import { useMemo } from 'react';
import { IoBarChart as FiBarChart2, IoCash as FiDollarSign, IoTrendingUp as FiTrendingUp } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { useGetPayoutSnapshotQuery } from '@/entities/payout/api/payouts.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const StudioDashboardPage = () => {
  const user = useAppSelector(selectSessionUser);
  const producerName = user?.displayName ?? '';
  const producerId = user?.id ?? '';
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' });
  const { data: snapshot } = useGetPayoutSnapshotQuery(producerId, { skip: !producerId });

  const creditedRevenue = snapshot?.creditedRevenue ?? 0;
  const grossRevenue = snapshot?.creditedRevenue ?? 0;

  const myTracks = useMemo(
    () =>
      (tracksQuery.data?.items ?? []).filter(
        (track) => track.producerDisplayName.trim().toLowerCase() === producerName.trim().toLowerCase(),
      ),
    [producerName, tracksQuery.data?.items],
  );

  const totalLikes = useMemo(() => myTracks.reduce((acc, track) => acc + track.likes, 0), [myTracks]);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Студия</h1>
        <p className='page__subtitle'>Треки, продажи и публикации продюсера.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <FiBarChart2 aria-hidden='true' />
          <strong className='kpi-value'>{myTracks.length}</strong>
          <span className='kpi-label'>Треки в каталоге</span>
        </article>
        <article className='panel studio-stat-card'>
          <FiTrendingUp aria-hidden='true' />
          <strong className='kpi-value'>{totalLikes}</strong>
          <span className='kpi-label'>Лайки</span>
        </article>
        <article className='panel studio-stat-card'>
          <FiDollarSign aria-hidden='true' />
          <strong className='kpi-value'>{creditedRevenue} ток.</strong>
          <span className='kpi-label'>Доход после комиссии</span>
        </article>
        <article className='panel studio-stat-card'>
          <FiDollarSign aria-hidden='true' />
          <strong className='kpi-value'>{grossRevenue} ток.</strong>
          <span className='kpi-label'>Продажи</span>
        </article>
      </section>

      <section className='panel'>
        <div className='row row--between'>
          <strong className='section-inline-title'>Быстрые действия</strong>
        </div>
        <div className='studio-actions'>
          <Link className='button button--primary' to='/studio/upload'>
            <span className='button__content'>
                <span className='button__label'>Загрузить трек</span>
            </span>
          </Link>
          <Link className='button button--ghost' to='/studio/tracks'>
            <span className='button__content'>
                <span className='button__label'>Мои треки</span>
            </span>
          </Link>
          <Link className='button button--ghost' to='/studio/transactions'>
            <span className='button__content'>
                <span className='button__label'>Транзакции</span>
            </span>
          </Link>
          {producerName ? (
            <Link className='button button--ghost' to={getProducerProfilePath(producerName)}>
              <span className='button__content'>
              <span className='button__label'>Публичный профиль</span>
              </span>
            </Link>
          ) : null}
        </div>
      </section>

      {tracksQuery.isLoading ? <LoadingState /> : null}

      {!tracksQuery.isLoading && myTracks.length === 0 ? (
        <EmptyState
          title='Опубликованных треков пока нет'
          description='Загрузите первый трек, чтобы открыть продажи.'
        />
      ) : null}
    </main>
  );
};
