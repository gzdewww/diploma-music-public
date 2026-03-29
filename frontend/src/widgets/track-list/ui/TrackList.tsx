import { memo, useCallback } from 'react';
import { FiHeart, FiInfo, FiMusic, FiPlay } from 'react-icons/fi';
import { Link } from 'react-router-dom';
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
}

interface TrackItemProps {
  track: TrackSummary;
  queue: TrackSummary[];
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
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
}: TrackActionsProps) => {
  const handlePlay = useCallback(() => {
    void onPlayTrack(track, queue);
  }, [onPlayTrack, queue, track]);

  return (
    <div className='track-actions'>
      <div className='track-actions__group'>
        <IconActionButton
          variant='primary'
          icon={<FiPlay aria-hidden='true' />}
          label={`Воспроизвести ${track.title}`}
          onClick={handlePlay}
        />
        <AddToCartButton track={track} compact />
      </div>

      <Tooltip content='Открыть страницу трека'>
        <Link
          className={cn('action-link', !detailsCompact && 'action-link--with-label')}
          to={`/tracks/${track.id}`}
          aria-label={`Открыть детали ${track.title}`}
        >
          <FiInfo aria-hidden='true' />
          {!detailsCompact ? <span>Детали</span> : null}
        </Link>
      </Tooltip>
    </div>
  );
});

TrackActions.displayName = 'TrackActions';

const TrackCardItem = memo(({ track, queue, onPlayTrack }: TrackItemProps) => {
  return (
    <Card className='track-showcase'>
      <Link className='track-showcase__media' to={`/tracks/${track.id}`}>
        <TrackCover track={track} className='track-cover track-cover--showcase' />
        <span className='track-showcase__shade' aria-hidden='true' />
        <span className='badge track-showcase__genre'>{track.genres[0] ?? 'Unknown'}</span>
      </Link>

      <div className='track-showcase__content'>
        <div className='row row--between'>
          <strong>{track.title}</strong>
          <span className='track-showcase__price'>от {formatPrice(track.prices.basic)}</span>
        </div>

        <div className='page__subtitle'>{track.producerDisplayName}</div>

        <div className='track-card__meta'>
          <span className='track-meta-pill'>
            <FiMusic aria-hidden='true' />
            {track.bpm} BPM
          </span>
          <span className='track-meta-pill'>{track.key}</span>
          <span className='track-meta-pill'>
            <FiHeart aria-hidden='true' />
            {track.likes}
          </span>
          <span className='track-meta-pill'>{dateFormatter.format(new Date(track.createdAt))}</span>
        </div>

        <TrackActions track={track} queue={queue} onPlayTrack={onPlayTrack} />
      </div>
    </Card>
  );
});

TrackCardItem.displayName = 'TrackCardItem';

const TrackListItem = memo(({ track, queue, onPlayTrack }: TrackItemProps) => {
  return (
    <Card className='track-row'>
      <Link className='track-row__cover' to={`/tracks/${track.id}`} aria-label={`Открыть ${track.title}`}>
        <TrackCover track={track} className='track-cover track-cover--row' />
      </Link>

      <div className='track-row__info'>
        <div className='row row--between'>
          <strong>{track.title}</strong>
          <span className='track-row__price'>от {formatPrice(track.prices.basic)}</span>
        </div>
        <div className='page__subtitle'>{track.producerDisplayName}</div>
        <div className='track-card__meta'>
          <span className='track-meta-pill'>{track.genres[0] ?? 'Unknown'}</span>
          <span className='track-meta-pill'>{track.bpm} BPM</span>
          <span className='track-meta-pill'>{track.key}</span>
          <span className='track-meta-pill'>
            <FiHeart aria-hidden='true' />
            {track.likes}
          </span>
        </div>
      </div>

      <TrackActions
        track={track}
        queue={queue}
        onPlayTrack={onPlayTrack}
        detailsCompact
      />
    </Card>
  );
});

TrackListItem.displayName = 'TrackListItem';

const TrackTableRow = memo(({ track, queue, onPlayTrack }: TrackItemProps) => {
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
      <td>{track.genres[0] ?? 'Unknown'}</td>
      <td>{track.bpm}</td>
      <td>{track.key}</td>
      <td>{track.likes}</td>
      <td>{formatPrice(track.prices.basic)}</td>
      <td>
        <TrackActions
          track={track}
          queue={queue}
          onPlayTrack={onPlayTrack}
          detailsCompact
        />
      </td>
    </tr>
  );
});

TrackTableRow.displayName = 'TrackTableRow';

const TrackTable = ({ tracks, onPlayTrack }: {
  tracks: TrackSummary[];
  onPlayTrack: (track: TrackSummary, queue: TrackSummary[]) => Promise<void>;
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
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const TrackList = ({ tracks, viewMode = 'cards' }: TrackListProps) => {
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
          />
        ))}
      </div>
    );
  }

  if (viewMode === 'table') {
    return <TrackTable tracks={tracks} onPlayTrack={handlePlayTrack} />;
  }

  return (
    <div className='track-grid'>
      {tracks.map((track) => (
        <TrackCardItem
          key={track.id}
          track={track}
          queue={tracks}
          onPlayTrack={handlePlayTrack}
        />
      ))}
    </div>
  );
};
