import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import {
  useGetCatalogTracksQuery,
  useUpdateTrackLifecycleMutation,
} from '@/entities/track/api/tracks.api';
import type {
  TrackLifecycleStatus,
  TrackSummary,
} from '@/entities/track/model/track.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';

interface LifecycleAction {
  status: TrackLifecycleStatus;
  label: string;
}

const lifecycleLabels: Record<TrackLifecycleStatus, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
  HIDDEN: 'Скрыт',
  ARCHIVED: 'Архив',
};

const lifecycleBadgeClass: Record<TrackLifecycleStatus, string> = {
  DRAFT: '',
  PUBLISHED: '',
  HIDDEN: 'badge--warning',
  ARCHIVED: 'badge--danger',
};

const resolveLifecycleActions = (status: TrackLifecycleStatus): LifecycleAction[] => {
  if (status === 'DRAFT') {
    return [
      { status: 'PUBLISHED', label: 'Опубликовать' },
      { status: 'ARCHIVED', label: 'В архив' },
    ];
  }

  if (status === 'PUBLISHED') {
    return [
      { status: 'DRAFT', label: 'В черновик' },
      { status: 'HIDDEN', label: 'Скрыть' },
      { status: 'ARCHIVED', label: 'В архив' },
    ];
  }

  if (status === 'HIDDEN') {
    return [
      { status: 'PUBLISHED', label: 'Вернуть в каталог' },
      { status: 'DRAFT', label: 'В черновик' },
      { status: 'ARCHIVED', label: 'В архив' },
    ];
  }

  return [
    { status: 'PUBLISHED', label: 'Опубликовать' },
    { status: 'DRAFT', label: 'В черновик' },
  ];
};

const hasExclusiveSale = (track: TrackSummary, purchases: ReturnType<typeof selectPurchases>) => {
  return purchases.some((purchase) =>
    purchase.items.some((item) => item.trackId === track.id && item.license === 'EXCLUSIVE'),
  );
};

export const StudioTracksPage = () => {
  const location = useLocation();
  const user = useAppSelector(selectSessionUser);
  const purchases = useAppSelector(selectPurchases);
  const tracksQuery = useGetCatalogTracksQuery({
    page: 1,
    pageSize: 250,
    sort: 'newest',
    includeUnpublished: true,
    producerName: user?.displayName,
  });
  const [updateTrackLifecycle] = useUpdateTrackLifecycleMutation();
  const [pendingTrackId, setPendingTrackId] = useState<string | null>(null);
  const uploadState = location.state as { uploadedTrackId?: string; uploadStatus?: TrackLifecycleStatus } | null;

  const myTracks = useMemo(
    () =>
      (tracksQuery.data?.items ?? [])
        .filter((track) => track.producerDisplayName === user?.displayName)
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    [tracksQuery.data?.items, user?.displayName],
  );

  const handleLifecycleAction = async (trackId: string, lifecycleStatus: TrackLifecycleStatus) => {
    setPendingTrackId(trackId);

    try {
      await updateTrackLifecycle({ trackId, lifecycleStatus }).unwrap();
    } finally {
      setPendingTrackId(null);
    }
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Мои треки</h1>
        <p className='page__subtitle'>Управляйте жизненным циклом: черновик, публикация, скрытие и архив.</p>
      </header>

      {tracksQuery.isLoading ? <LoadingState /> : null}
      {tracksQuery.isError ? <ErrorState message='Не удалось загрузить треки студии.' /> : null}

      {uploadState?.uploadedTrackId ? (
        <p className='form-hint'>
          Трек загружен. Статус: {lifecycleLabels[uploadState.uploadStatus ?? 'DRAFT']}.
        </p>
      ) : null}

      {!tracksQuery.isLoading && !tracksQuery.isError && myTracks.length === 0 ? (
        <EmptyState
          title='Список треков пока пуст'
          description='Перейдите к загрузке, чтобы добавить первый релиз.'
        />
      ) : null}

      {myTracks.length > 0 ? (
        <section className='panel grid'>
          {myTracks.map((track) => {
            const isExclusiveSold = hasExclusiveSale(track, purchases);
            const status = isExclusiveSold ? 'ARCHIVED' : track.lifecycleStatus;
            const actions = resolveLifecycleActions(status);
            const isBusy = pendingTrackId === track.id;

            return (
              <article key={track.id} className='row row--between'>
                <div className='grid'>
                  <strong>{track.title}</strong>
                  <div className='row'>
                    <span className={`badge ${lifecycleBadgeClass[status]}`.trim()}>{lifecycleLabels[status]}</span>
                    {isExclusiveSold ? <span className='badge badge--danger'>Exclusive sold</span> : null}
                    <span className='track-meta-pill'>Created: {new Date(track.createdAt).toLocaleDateString('ru-RU')}</span>
                  </div>
                  <small className='page__subtitle'>
                    {track.genres[0] ?? 'Genre'} • {track.bpm} BPM • {track.key}
                  </small>
                </div>

                <div className='row'>
                  {actions.map((action) => (
                    <button
                      key={action.status}
                      type='button'
                      className='button button--ghost'
                      disabled={isBusy || isExclusiveSold || status === action.status}
                      onClick={() => void handleLifecycleAction(track.id, action.status)}
                    >
                      <span className='button__content'>
                        <span className='button__label'>{action.label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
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
