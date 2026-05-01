import { memo, useCallback } from 'react';
import { IoEye as FiEye, IoInformationCircle as FiInfo, IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { IoBookmark as FaBookmark, IoBookmark as FaRegBookmark, IoHeart as FaHeart, IoHeart as FaRegHeart } from 'react-icons/io5';
import { PiPauseFill as FaPauseCircle, PiPlayFill as FaPlayCircle } from 'react-icons/pi';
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
import { getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { Button } from '@/shared/ui/button/Button';
import { Card } from '@/shared/ui/card/Card';

export type TrackViewMode = 'cards' | 'list' | 'table';

interface TrackListProps {
  tracks: TrackSummary[];
  viewMode?: TrackViewMode;
  onOpenQuickView?: (track: TrackSummary) => void;
}

interface TrackItemProps {
  track: TrackSummary;
  queue: TrackSummary[];
  currentTrackId: string | null;
  isPlayerPlaying: boolean;
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
  onTogglePlayback: () => Promise<void>;
  onOpenQuickView?: (track: TrackSummary) => void;
}

interface TrackActionsProps extends TrackItemProps {
  detailsCompact?: boolean;
  withCoverOverlay?: boolean;
  className?: string;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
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

const TrackCoverFacts = ({
  track,
  compact = false,
  showcase = false,
}: {
  track: TrackSummary;
  compact?: boolean;
  showcase?: boolean;
}) => {
  if (showcase) {
    return (
      <span className='track-cover-facts track-cover-facts--showcase' aria-label='Метаданные трека'>
        <span>{track.bpm} BPM</span>
        <span>{track.key}</span>
      </span>
    );
  }
  return (
    <span className={cn('track-cover-facts', compact && 'track-cover-facts--compact')} aria-label='Метаданные трека'>
      <span>{track.genres[0] ?? 'Жанр'}</span>
      <span>{track.bpm} BPM</span>
      <span>{track.key}</span>
      <span>{dateFormatter.format(new Date(track.createdAt))}</span>
      {track.album ? <span>{track.album}</span> : null}
    </span>
  );
};

const TrackViewsPill = ({ count }: { count: number }) => (
  <span className='track-meta-pill track-meta-pill--social' aria-label={`Просмотры: ${count}`}>
    <FiEye aria-hidden='true' />
    {count}
  </span>
);

const TrackCoverPlayOverlay = ({
  track,
  queue,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
}: Pick<TrackItemProps, 'track' | 'queue' | 'currentTrackId' | 'isPlayerPlaying' | 'onPlayTrack' | 'onTogglePlayback'>) => {
  const dispatch = useAppDispatch();

  const isCurrentTrack = currentTrackId === track.id;
  const isCurrentTrackPlaying = isCurrentTrack && isPlayerPlaying;

  const handleOverlayPlay = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    dispatch(registerTrackView(track.id));

    if (isCurrentTrack) {
      void onTogglePlayback();
      return;
    }

    void onPlayTrack(track, queue);
  };

  return (
    <button
      type='button'
      className={cn('track-cover-overlay', isCurrentTrackPlaying && 'track-cover-overlay--active')}
      aria-label={isCurrentTrackPlaying ? `Пауза ${track.title}` : `Воспроизвести ${track.title}`}
      onClick={handleOverlayPlay}
    >
      {isCurrentTrackPlaying ? <FaPauseCircle aria-hidden='true' /> : <FaPlayCircle aria-hidden='true' />}
    </button>
  );
};

const TrackActions = memo(({
  track,
  queue,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
  detailsCompact = false,
  withCoverOverlay = false,
  className,
  onOpenQuickView,
}: TrackActionsProps) => {
  const dispatch = useAppDispatch();
  const liked = useAppSelector(selectIsTrackLiked(track.id));
  const favorited = useAppSelector(selectIsTrackFavorited(track.id));
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));
  const isUnavailable = track.isArchived || isExclusiveSold;
  const isCurrentTrackPlaying = currentTrackId === track.id && isPlayerPlaying;
  const likesCount = track.likes + (liked ? 1 : 0);
  const favoriteCount = favorited ? 1 : 0;

  const handlePlay = useCallback(() => {
    dispatch(registerTrackView(track.id));

    if (currentTrackId === track.id) {
      void onTogglePlayback();
      return;
    }

    void onPlayTrack(track, queue);
  }, [currentTrackId, dispatch, onPlayTrack, onTogglePlayback, queue, track]);

  return (
    <div className={cn('track-actions', className)}>
      <div className='track-actions__group'>
        {!withCoverOverlay ? (
          <IconActionButton
            variant='primary'
            icon={isCurrentTrackPlaying ? <FaPauseCircle aria-hidden='true' /> : <FaPlayCircle aria-hidden='true' />}
            label={isCurrentTrackPlaying ? `Пауза ${track.title}` : `Воспроизвести ${track.title}`}
            onClick={handlePlay}
          />
        ) : null}

        <Button
          type='button'
          variant='ghost'
          className={cn('button--toggle-text', 'button--toggle-like', 'button--like-counter', liked && 'is-active')}
          startIcon={liked ? <FaHeart aria-hidden='true' /> : <FaRegHeart aria-hidden='true' />}
          aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
          onClick={() => dispatch(toggleLike(track.id))}
        >
          {likesCount}
        </Button>

        <Button
          type='button'
          variant='ghost'
          className={cn('button--toggle-text', 'button--toggle-favorite', 'button--favorite-counter', favorited && 'is-active')}
          startIcon={favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}
          aria-label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
          onClick={() => dispatch(toggleFavorite(track.id))}
        >
          {favoriteCount}
        </Button>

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

      <Link
        className={cn('action-link', !detailsCompact && 'action-link--with-label')}
        to={getTrackPath(track.id)}
        aria-label={`Открыть детали ${track.title}`}
        onClick={() => dispatch(registerTrackView(track.id))}
      >
        <FiInfo aria-hidden='true' />
        {!detailsCompact ? <span>Детали</span> : null}
      </Link>
    </div>
  );
});

TrackActions.displayName = 'TrackActions';

const lifecycleStatusLabels: Record<TrackSummary['lifecycleStatus'], string> = {
  DRAFT: 'Черновик',
  PUBLISHED: '',
  HIDDEN: 'Скрыт',
  ARCHIVED: 'Архив',
};

const TrackStateBadge = ({ track }: { track: TrackSummary }) => {
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));

  if (isExclusiveSold) {
    return <span className='badge badge--danger'>Exclusive продан</span>;
  }

  if (track.lifecycleStatus === 'ARCHIVED' || track.isArchived) {
    return <span className='badge badge--danger'>Архив</span>;
  }

  if (track.lifecycleStatus === 'HIDDEN') {
    return <span className='badge badge--warning'>Скрыт</span>;
  }

  if (track.lifecycleStatus === 'DRAFT') {
    return <span className='badge'>Черновик</span>;
  }

  const fallback = lifecycleStatusLabels[track.lifecycleStatus];
  return fallback ? <span className='badge'>{fallback}</span> : null;
};

const TrackCardItem = memo(({
  track,
  queue,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
  onOpenQuickView,
}: TrackItemProps) => {
  const viewCount = useAppSelector(selectTrackViewCount(track.id));

  return (
    <Card className='track-showcase'>
      <div className='track-cover-shell track-cover-shell--showcase'>
        <Link className='track-showcase__media' to={getTrackPath(track.id)} aria-label={`Открыть ${track.title}`}>
          <TrackCover track={track} className='track-cover track-cover--showcase' />
          <span className='track-showcase__shade' aria-hidden='true' />
          <TrackCoverFacts track={track} showcase />
        </Link>

        <TrackCoverPlayOverlay
          track={track}
          queue={queue}
          currentTrackId={currentTrackId}
          isPlayerPlaying={isPlayerPlaying}
          onPlayTrack={onPlayTrack}
          onTogglePlayback={onTogglePlayback}
        />

        <div className='track-showcase__state'>
          <TrackStateBadge track={track} />
        </div>
      </div>

      <div className='track-showcase__content'>
        <div className='track-showcase__head'>
          <Link className='track-showcase__title track-card__title-link' to={getTrackPath(track.id)}>
            {track.title}
          </Link>
          <span className='track-showcase__price'>от {formatPrice(track.prices.basic)}</span>
        </div>

        <div className='track-showcase__byline'>
          <Link className='track-showcase__producer track-card__producer-link' to={getProducerPath(track.producerDisplayName)}>
            {track.producerDisplayName}
          </Link>
          <span className='track-showcase__byline-sep' aria-hidden='true'>·</span>
          <span className='track-showcase__views' aria-label={`Просмотры: ${viewCount}`}>
            <FiEye aria-hidden='true' />
            {viewCount}
          </span>
        </div>

        <TrackActions
          className='track-showcase__actions'
          track={track}
          queue={queue}
          currentTrackId={currentTrackId}
          isPlayerPlaying={isPlayerPlaying}
          onPlayTrack={onPlayTrack}
          onTogglePlayback={onTogglePlayback}
          withCoverOverlay
          detailsCompact
          onOpenQuickView={onOpenQuickView}
        />
      </div>
    </Card>
  );
});

TrackCardItem.displayName = 'TrackCardItem';

const TrackListItem = memo(({
  track,
  queue,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
  onOpenQuickView,
}: TrackItemProps) => {
  const viewCount = useAppSelector(selectTrackViewCount(track.id));

  return (
    <Card className='track-row'>
      <div className='track-cover-shell track-cover-shell--row'>
        <Link className='track-row__cover' to={getTrackPath(track.id)} aria-label={`Открыть ${track.title}`}>
          <TrackCover track={track} className='track-cover track-cover--row' />
          <TrackCoverFacts track={track} compact />
        </Link>

        <TrackCoverPlayOverlay
          track={track}
          queue={queue}
          currentTrackId={currentTrackId}
          isPlayerPlaying={isPlayerPlaying}
          onPlayTrack={onPlayTrack}
          onTogglePlayback={onTogglePlayback}
        />
      </div>

      <div className='track-row__info'>
        <div className='track-row__headline'>
          <Link className='track-row__title track-card__title-link' to={getTrackPath(track.id)}>
            {track.title}
          </Link>
          <span className='track-row__price'>от {formatPrice(track.prices.basic)}</span>
        </div>
        <div className='track-row__subline'>
          <Link className='track-card__producer-link page__subtitle' to={getProducerPath(track.producerDisplayName)}>
            {track.producerDisplayName}
          </Link>
          <TrackStateBadge track={track} />
        </div>
        <div className='track-card__meta'>
          <TrackViewsPill count={viewCount} />
        </div>
      </div>

      <TrackActions
        className='track-row__actions'
        track={track}
        queue={queue}
        currentTrackId={currentTrackId}
        isPlayerPlaying={isPlayerPlaying}
        onPlayTrack={onPlayTrack}
        onTogglePlayback={onTogglePlayback}
        detailsCompact
        withCoverOverlay
        onOpenQuickView={onOpenQuickView}
      />
    </Card>
  );
});

TrackListItem.displayName = 'TrackListItem';

const TrackTableRow = memo(({
  track,
  queue,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
  onOpenQuickView,
}: TrackItemProps) => {
  const viewCount = useAppSelector(selectTrackViewCount(track.id));

  return (
    <tr className='track-table__row'>
      <td className='track-table__cell track-table__cell--track' data-label='Трек'>
        <div className='track-table__track-cell'>
          <div className='track-cover-shell track-cover-shell--table'>
            <Link
              className='track-table__cover-link'
              to={getTrackPath(track.id)}
              aria-label={`Открыть ${track.title}`}
            >
              <TrackCover track={track} className='track-cover track-cover--table' />
              <TrackCoverFacts track={track} compact />
            </Link>

            <TrackCoverPlayOverlay
              track={track}
              queue={queue}
              currentTrackId={currentTrackId}
              isPlayerPlaying={isPlayerPlaying}
              onPlayTrack={onPlayTrack}
              onTogglePlayback={onTogglePlayback}
            />
          </div>

          <div className='track-table__identity'>
            <Link className='track-table__title track-card__title-link' to={getTrackPath(track.id)}>
              {track.title}
            </Link>
            <div className='track-table__producer'>
              <Link className='track-card__producer-link page__subtitle' to={getProducerPath(track.producerDisplayName)}>
                {track.producerDisplayName}
              </Link>
            </div>
          </div>
        </div>
      </td>
      <td className='track-table__cell' data-label='Жанр'><span className='track-table__value'>{track.genres[0] ?? 'Жанр'}</span></td>
      <td className='track-table__cell' data-label='BPM'><span className='track-table__value'>{track.bpm}</span></td>
      <td className='track-table__cell' data-label='Ключ'><span className='track-table__value'>{track.key}</span></td>
      <td className='track-table__cell' data-label='Просмотры'><span className='track-table__value track-table__value--social'><FiEye aria-hidden='true' />{viewCount}</span></td>
      <td className='track-table__cell' data-label='Цена'><span className='track-table__value track-table__value--price'>{formatPrice(track.prices.basic)}</span></td>
      <td className='track-table__cell track-table__cell--actions' data-label='Действия'>
        <TrackActions
          className='track-table__actions'
          track={track}
          queue={queue}
          currentTrackId={currentTrackId}
          isPlayerPlaying={isPlayerPlaying}
          onPlayTrack={onPlayTrack}
          onTogglePlayback={onTogglePlayback}
          detailsCompact
          withCoverOverlay
          onOpenQuickView={onOpenQuickView}
        />
      </td>
    </tr>
  );
});

TrackTableRow.displayName = 'TrackTableRow';

const TrackTable = ({
  tracks,
  currentTrackId,
  isPlayerPlaying,
  onPlayTrack,
  onTogglePlayback,
  onOpenQuickView,
}: {
  tracks: TrackSummary[];
  currentTrackId: string | null;
  isPlayerPlaying: boolean;
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
  onTogglePlayback: () => Promise<void>;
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
            <th>Просмотры</th>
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
              currentTrackId={currentTrackId}
              isPlayerPlaying={isPlayerPlaying}
              onPlayTrack={onPlayTrack}
              onTogglePlayback={onTogglePlayback}
              onOpenQuickView={onOpenQuickView}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const TrackList = ({ tracks, viewMode = 'cards', onOpenQuickView }: TrackListProps) => {
  const { playTrack, togglePlayback, state } = usePlayerController({ enableLifecycle: false });

  const handlePlayTrack = useCallback(
    (track: TrackSummary, queue: TrackSummary[]) => playTrack(track, queue),
    [playTrack],
  );

  const currentTrackId = state.currentTrack?.id ?? null;
  const isPlayerPlaying = state.status === 'playing';

  if (viewMode === 'list') {
    return (
      <div className='track-list'>
        {tracks.map((track) => (
          <TrackListItem
            key={track.id}
            track={track}
            queue={tracks}
            currentTrackId={currentTrackId}
            isPlayerPlaying={isPlayerPlaying}
            onPlayTrack={handlePlayTrack}
            onTogglePlayback={togglePlayback}
            onOpenQuickView={onOpenQuickView}
          />
        ))}
      </div>
    );
  }

  if (viewMode === 'table') {
    return (
      <TrackTable
        tracks={tracks}
        currentTrackId={currentTrackId}
        isPlayerPlaying={isPlayerPlaying}
        onPlayTrack={handlePlayTrack}
        onTogglePlayback={togglePlayback}
        onOpenQuickView={onOpenQuickView}
      />
    );
  }

  return (
    <div className='track-grid'>
      {tracks.map((track) => (
        <TrackCardItem
          key={track.id}
          track={track}
          queue={tracks}
          currentTrackId={currentTrackId}
          isPlayerPlaying={isPlayerPlaying}
          onPlayTrack={handlePlayTrack}
          onTogglePlayback={togglePlayback}
          onOpenQuickView={onOpenQuickView}
        />
      ))}
    </div>
  );
};










