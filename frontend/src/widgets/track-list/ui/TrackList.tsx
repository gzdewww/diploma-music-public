import { memo, useCallback } from 'react';
import { FiEye, FiHeart, FiInfo, FiMusic, FiPlay } from 'react-icons/fi';
import { FaBookmark, FaHeart, FaRegBookmark, FaRegHeart } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  selectIsTrackFavorited,
  selectIsTrackLiked,
  selectTrackViewCount,
} from '@/entities/engagement/model/engagement.selectors';
import { registerTrackView, toggleFavorite, toggleLike } from '@/entities/engagement/model/engagement.slice';
import { selectHasExclusiveSaleForTrack } from '@/entities/order/model/order.selectors';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { cn } from '@/shared/lib/cn';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { Card } from '@/shared/ui/card/Card';
import { Tooltip } from '@/shared/ui/tooltip/Tooltip';

export type TrackViewMode = 'cards' | 'list' | 'table';

interface TrackListProps {
  tracks: TrackSummary[];
  viewMode?: TrackViewMode;
  onOpenQuickView?: (track: TrackSummary) => void;
}

interface TrackItemProps {
  track: TrackSummary;
  queue: TrackSummary[];
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
  onOpenQuickView?: (track: TrackSummary) => void;
}

interface TrackActionsProps extends TrackItemProps {
  detailsCompact?: boolean;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const formatPrice = (price: number) => `${price} ток.`;

const TrackCover = ({ track, className }: { track: TrackSummary; className: string }) => {
  if (track.coverUrl) {
    return <img className={className} src={track.coverUrl} alt={`Обложка ${track.title}`} loading='lazy' />;
  }

  return (
    <span className={cn(className, 'track-cover--fallback')} aria-hidden='true'>
      <FiMusic />
    </span>
  );
};

const TrackActions = memo(({
  track,
  queue,
  onPlayTrack,
  detailsCompact = false,
  onOpenQuickView,
}: TrackActionsProps) => {
  const dispatch = useAppDispatch();
  const liked = useAppSelector(selectIsTrackLiked(track.id));
  const favorited = useAppSelector(selectIsTrackFavorited(track.id));
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));
  const isUnavailable = track.isArchived || isExclusiveSold;

  const handlePlay = useCallback(() => {
    dispatch(registerTrackView(track.id));
    void onPlayTrack(track, queue);
  }, [dispatch, onPlayTrack, queue, track]);

  return (
    <div className='track-actions'>
      <div className='track-actions__group'>
        <IconActionButton
          variant='primary'
          icon={<FiPlay aria-hidden='true' />}
          label={`Воспроизвести ${track.title}`}
          onClick={handlePlay}
        />

        <IconActionButton
          variant='ghost'
          className={cn('button--toggle-icon', 'button--toggle-like', liked && 'is-active')}
          icon={liked ? <FaHeart aria-hidden='true' /> : <FaRegHeart aria-hidden='true' />}
          label={liked ? 'Убрать лайк' : 'Поставить лайк'}
          onClick={() => dispatch(toggleLike(track.id))}
        />

        <IconActionButton
          variant='ghost'
          className={cn('button--toggle-icon', 'button--toggle-favorite', favorited && 'is-active')}
          icon={favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}
          label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
          onClick={() => dispatch(toggleFavorite(track.id))}
        />

        <AddToCartButton track={track} compact disabled={isUnavailable} />

        {onOpenQuickView ? (
          <IconActionButton
            variant='ghost'
            icon={<FiEye aria-hidden='true' />}
            label='Быстрый просмотр'
            onClick={() => onOpenQuickView(track)}
          />
        ) : null}
      </div>

      <Tooltip content='Открыть страницу трека'>
        <Link
          className={cn('action-link', !detailsCompact && 'action-link--with-label')}
          to={`/tracks/${track.id}`}
          aria-label={`Открыть детали ${track.title}`}
          onClick={() => dispatch(registerTrackView(track.id))}
        >
          <FiInfo aria-hidden='true' />
          {!detailsCompact ? <span>Детали</span> : null}
        </Link>
      </Tooltip>
    </div>
  );
});

TrackActions.displayName = 'TrackActions';

const TrackStateBadge = ({ track }: { track: TrackSummary }) => {
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));

  if (track.isArchived) {
    return <span className='badge badge--warning'>Архив</span>;
  }

  if (isExclusiveSold) {
    return <span className='badge badge--danger'>Exclusive sold</span>;
  }

  return null;
};

const TrackCardItem = memo(({ track, queue, onPlayTrack, onOpenQuickView }: TrackItemProps) => {
  const liked = useAppSelector(selectIsTrackLiked(track.id));
  const viewCount = useAppSelector(selectTrackViewCount(track.id));

  return (
    <Card className='track-showcase'>
      <Link className='track-showcase__media' to={`/tracks/${track.id}`}>
        <TrackCover track={track} className='track-cover track-cover--showcase' />
        <span className='track-showcase__shade' aria-hidden='true' />
        <span className='badge track-showcase__genre'>{track.genres[0] ?? 'Жанр'}</span>
      </Link>

      <div className='track-showcase__content'>
        <div className='row row--between'>
          <strong className='track-card__title'>{track.title}</strong>
          <span className='track-showcase__price'>от {formatPrice(track.prices.basic)}</span>
        </div>

        <div className='row row--between'>
          <div className='page__subtitle'>{track.producerDisplayName}</div>
          <TrackStateBadge track={track} />
        </div>

        <div className='track-card__meta'>
          <span className='track-meta-pill'>
            <FiMusic aria-hidden='true' />
            {track.bpm} BPM
          </span>
          <span className='track-meta-pill'>{track.key}</span>
          <span className='track-meta-pill'>
            <FiHeart aria-hidden='true' />
            {track.likes + (liked ? 1 : 0)}
          </span>
          <span className='track-meta-pill'>Просм. {track.likes * 3 + viewCount}</span>
          <span className='track-meta-pill'>{dateFormatter.format(new Date(track.createdAt))}</span>
        </div>

        <TrackActions
          track={track}
          queue={queue}
          onPlayTrack={onPlayTrack}
          onOpenQuickView={onOpenQuickView}
        />
      </div>
    </Card>
  );
});

TrackCardItem.displayName = 'TrackCardItem';

const TrackListItem = memo(({ track, queue, onPlayTrack, onOpenQuickView }: TrackItemProps) => {
  const liked = useAppSelector(selectIsTrackLiked(track.id));

  return (
    <Card className='track-row'>
      <Link className='track-row__cover' to={`/tracks/${track.id}`} aria-label={`Открыть ${track.title}`}>
        <TrackCover track={track} className='track-cover track-cover--row' />
      </Link>

      <div className='track-row__info'>
        <div className='row row--between'>
          <strong className='track-row__title'>{track.title}</strong>
          <span className='track-row__price'>от {formatPrice(track.prices.basic)}</span>
        </div>
        <div className='row row--between'>
          <div className='page__subtitle'>{track.producerDisplayName}</div>
          <TrackStateBadge track={track} />
        </div>
        <div className='track-card__meta'>
          <span className='track-meta-pill'>{track.genres[0] ?? 'Жанр'}</span>
          <span className='track-meta-pill'>{track.bpm} BPM</span>
          <span className='track-meta-pill'>{track.key}</span>
          <span className='track-meta-pill'>
            <FiHeart aria-hidden='true' />
            {track.likes + (liked ? 1 : 0)}
          </span>
        </div>
      </div>

      <TrackActions
        track={track}
        queue={queue}
        onPlayTrack={onPlayTrack}
        detailsCompact
        onOpenQuickView={onOpenQuickView}
      />
    </Card>
  );
});

TrackListItem.displayName = 'TrackListItem';

const TrackTableRow = memo(({ track, queue, onPlayTrack, onOpenQuickView }: TrackItemProps) => {
  const liked = useAppSelector(selectIsTrackLiked(track.id));

  return (
    <tr>
      <td>
        <div className='track-table__track-cell'>
          <Link
            className='track-table__cover-link'
            to={`/tracks/${track.id}`}
            aria-label={`Открыть ${track.title}`}
          >
            <TrackCover track={track} className='track-cover track-cover--table' />
          </Link>
          <div>
            <div className='track-table__title'>{track.title}</div>
            <div className='page__subtitle'>{track.producerDisplayName}</div>
          </div>
        </div>
      </td>
      <td>{track.genres[0] ?? 'Жанр'}</td>
      <td>{track.bpm}</td>
      <td>{track.key}</td>
      <td>{track.likes + (liked ? 1 : 0)}</td>
      <td>{formatPrice(track.prices.basic)}</td>
      <td>
        <TrackActions
          track={track}
          queue={queue}
          onPlayTrack={onPlayTrack}
          detailsCompact
          onOpenQuickView={onOpenQuickView}
        />
      </td>
    </tr>
  );
});

TrackTableRow.displayName = 'TrackTableRow';

const TrackTable = ({ tracks, onPlayTrack, onOpenQuickView }: {
  tracks: TrackSummary[];
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
  onOpenQuickView?: (track: TrackSummary) => void;
}) => {
  return (
    <div className='track-table panel'>
      <table className='track-table__table'>
        <thead>
          <tr>
            <th>Трек</th>
            <th>Жанр</th>
            <th>BPM</th>
            <th>Ключ</th>
            <th>Лайки</th>
            <th>Цена</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {tracks.map((track) => (
            <TrackTableRow
              key={track.id}
              track={track}
              queue={tracks}
              onPlayTrack={onPlayTrack}
              onOpenQuickView={onOpenQuickView}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const TrackList = ({ tracks, viewMode = 'cards', onOpenQuickView }: TrackListProps) => {
  const { playTrack } = usePlayerController();

  const handlePlayTrack = useCallback(
    (track: TrackSummary, queue: TrackSummary[]) => playTrack(track, queue),
    [playTrack],
  );

  if (viewMode === 'list') {
    return (
      <div className='track-list'>
        {tracks.map((track) => (
          <TrackListItem
            key={track.id}
            track={track}
            queue={tracks}
            onPlayTrack={handlePlayTrack}
            onOpenQuickView={onOpenQuickView}
          />
        ))}
      </div>
    );
  }

  if (viewMode === 'table') {
    return <TrackTable tracks={tracks} onPlayTrack={handlePlayTrack} onOpenQuickView={onOpenQuickView} />;
  }

  return (
    <div className='track-grid'>
      {tracks.map((track) => (
        <TrackCardItem
          key={track.id}
          track={track}
          queue={tracks}
          onPlayTrack={handlePlayTrack}
          onOpenQuickView={onOpenQuickView}
        />
      ))}
    </div>
  );
};
