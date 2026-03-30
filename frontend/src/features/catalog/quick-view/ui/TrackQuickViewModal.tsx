import { useMemo, useState } from 'react';
import { FiMusic, FiPlay } from 'react-icons/fi';
import { FaBookmark, FaHeart, FaRegBookmark, FaRegHeart } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectIsTrackFavorited, selectIsTrackLiked } from '@/entities/engagement/model/engagement.selectors';
import { toggleFavorite, toggleLike } from '@/entities/engagement/model/engagement.slice';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';

interface TrackQuickViewModalProps {
  track: TrackSummary | null;
  onClose: () => void;
}

export const TrackQuickViewModal = ({ track, onClose }: TrackQuickViewModalProps) => {
  const [license, setLicense] = useState<LicenseType>('BASIC');
  const dispatch = useAppDispatch();
  const { playTrack } = usePlayerController();

  const liked = useAppSelector(selectIsTrackLiked(track?.id ?? ''));
  const favorited = useAppSelector(selectIsTrackFavorited(track?.id ?? ''));

  const price = useMemo(() => {
    if (!track) {
      return 0;
    }

    if (license === 'PREMIUM') {
      return track.prices.premium;
    }

    if (license === 'EXCLUSIVE') {
      return track.prices.exclusive;
    }

    return track.prices.basic;
  }, [license, track]);

  if (!track) {
    return null;
  }

  return (
    <Modal isOpen={Boolean(track)} onClose={onClose} title='Быстрый просмотр'>
      <div className='quick-view'>
        <div className='quick-view__media'>
          {track.coverUrl ? (
            <img src={track.coverUrl} alt={`Обложка ${track.title}`} className='quick-view__cover' />
          ) : (
            <div className='quick-view__cover quick-view__cover--fallback'>
              <FiMusic aria-hidden='true' />
            </div>
          )}
        </div>

        <div className='quick-view__content'>
          <div className='row row--between'>
            <div>
              <h3>{track.title}</h3>
              <div className='page__subtitle'>{track.producerDisplayName}</div>
            </div>
            <span className='badge'>от {track.prices.basic} ток.</span>
          </div>

          <div className='track-card__meta'>
            <span className='track-meta-pill'>{track.genres.join(', ')}</span>
            <span className='track-meta-pill'>{track.bpm} BPM</span>
            <span className='track-meta-pill'>{track.key}</span>
            <span className='track-meta-pill'>{track.tags.join(', ')}</span>
          </div>

          <div className='row quick-view__actions'>
            <Button
              type='button'
              variant='primary'
              iconOnly
              startIcon={<FiPlay aria-hidden='true' />}
              aria-label='Прослушать'
              onClick={() => void playTrack(track, [track])}
            />
            <Button
              type='button'
              variant='ghost'
              className={cn('button--toggle-text', 'button--toggle-like', 'button--like-counter', liked && 'is-active')}
              startIcon={liked ? <FaHeart aria-hidden='true' /> : <FaRegHeart aria-hidden='true' />}
              aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
              onClick={() => dispatch(toggleLike(track.id))}
            >
              {track.likes + (liked ? 1 : 0)}
            </Button>
            <Button
              type='button'
              variant='ghost'
              iconOnly
              className={cn('button--toggle-icon', 'button--toggle-favorite', favorited && 'is-active')}
              startIcon={favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}
              aria-label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
              onClick={() => dispatch(toggleFavorite(track.id))}
            />
          </div>

          <div className='license-pills'>
            {(['BASIC', 'PREMIUM', 'EXCLUSIVE'] as const).map((option) => (
              <button
                key={option}
                type='button'
                className={`license-pill ${license === option ? 'license-pill--active' : ''}`}
                onClick={() => setLicense(option)}
              >
                {option} • {option === 'BASIC' ? track.prices.basic : option === 'PREMIUM' ? track.prices.premium : track.prices.exclusive} ток.
              </button>
            ))}
          </div>

          <div className='row row--between'>
            <strong>Выбрано: {license}</strong>
            <strong>{price} ток.</strong>
          </div>

          <div className='row'>
            <AddToCartButton track={track} license={license} />
            <Link className='button button--ghost' to={`/tracks/${track.id}`} onClick={onClose}>
              <span className='button__content'>
                <span className='button__label'>Открыть страницу трека</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
};
