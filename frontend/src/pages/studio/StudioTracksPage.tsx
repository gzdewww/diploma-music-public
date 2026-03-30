import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';

export const StudioTracksPage = () => {
  const user = useAppSelector(selectSessionUser);
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'newest' });

  const myTracks = useMemo(
    () => (tracksQuery.data?.items ?? []).filter((track) => track.producerDisplayName === user?.displayName),
    [tracksQuery.data?.items, user?.displayName],
  );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Мои треки</h1>
        <p className='page__subtitle'>Управляйте каталогом и отслеживайте статус публикаций.</p>
      </header>

      {tracksQuery.isLoading ? <LoadingState /> : null}

      {!tracksQuery.isLoading && myTracks.length === 0 ? (
        <EmptyState
          title='Список треков пока пуст'
          description='Перейдите к загрузке, чтобы добавить первый релиз.'
        />
      ) : null}

      {myTracks.length > 0 ? <TrackList tracks={myTracks} viewMode='table' /> : null}

      <div className='row section-row-spacer'>
        <Link className='button button--primary' to='/studio/upload'>
          <span className='button__content'><span className='button__label'>Загрузить новый трек</span></span>
        </Link>
      </div>
    </main>
  );
};

