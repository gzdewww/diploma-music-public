import { useMemo, useState } from 'react';
import { IoBagHandleSharp as FiShoppingBag, IoMusicalNotesSharp as FiDisc, IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { IoBookmark as FaBookmark, IoBookmark as FaRegBookmark, IoHeart as FaHeart, IoHeart as FaRegHeart } from 'react-icons/io5';
import { PiPauseFill as FaPauseCircle, PiPlayFill as FaPlayCircle } from 'react-icons/pi';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import { selectIsTrackFavorited, selectIsTrackLiked } from '@/entities/engagement/model/engagement.selectors';
import { toggleFavorite, toggleLike } from '@/entities/engagement/model/engagement.slice';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { cn } from '@/shared/lib/cn';
import { getAlbumPath, getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import { resolveLicensePrice } from '@/widgets/track-product/model/licenseComparison';

interface TrackQuickViewModalProps {
  track: TrackSummary | null;
  onClose: () => void;
}

export const TrackQuickViewModal = ({ track, onClose }: TrackQuickViewModalProps) => {
  const [license, setLicense] = useState<LicenseType>('BASIC');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { playTrack, state, togglePlayback } = usePlayerController({ enableLifecycle: false });

  const liked = useAppSelector(selectIsTrackLiked(track?.id ?? ''));
  const favorited = useAppSelector(selectIsTrackFavorited(track?.id ?? ''));

  const price = useMemo(() => {
    if (!track) {
      return 0;
    }

    return resolveLicensePrice(license, track.prices);
  }, [license, track]);

  if (!track) {
    return null;
  }

  const isCurrentTrackPlaying = state.currentTrack?.id === track.id && state.status === 'playing';

  const handlePlayToggle = () => {
    if (state.currentTrack?.id === track.id) {
      void togglePlayback();
      return;
    }

    void playTrack(track, [track]);
  };

  const handleBuyNow = () => {
    dispatch(
      addCartItem({
        trackId: track.id,
        title: track.title,
        producerDisplayName: track.producerDisplayName,
        license,
        price,
      }),
    );

    onClose();
    navigate('/checkout');
  };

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
              <h3>
                <Link className='quick-view__title-link' to={getTrackPath(track.id)} onClick={onClose}>
                  {track.title}
                </Link>
              </h3>
              <div className='page__subtitle'>
                <Link className='quick-view__producer-link' to={getProducerPath(track.producerDisplayName)} onClick={onClose}>
                  {track.producerDisplayName}
                </Link>
              </div>
            </div>
            <span className='badge'>от {track.prices.basic} ток.</span>
          </div>

          <div className='track-card__meta'>
            <span className='track-meta-pill'>{track.genres.join(', ')}</span>
            <span className='track-meta-pill'>{track.bpm} BPM</span>
            <span className='track-meta-pill'>{track.key}</span>
            {track.album ? (
              <Link className='track-meta-pill quick-view__album-pill' to={getAlbumPath(track.album)} onClick={onClose}>
                <FiDisc aria-hidden='true' />
                {track.album}
              </Link>
            ) : null}
          </div>

          <div className='row quick-view__actions'>
            <Button
              type='button'
              variant='primary'
              iconOnly
              startIcon={isCurrentTrackPlaying ? <FaPauseCircle aria-hidden='true' /> : <FaPlayCircle aria-hidden='true' />}
              aria-label={isCurrentTrackPlaying ? 'Пауза' : 'Play'}
              onClick={handlePlayToggle}
            />

            <Button
              type='button'
              variant='ghost'
              className={cn(
                'button--toggle-text',
                'button--toggle-like',
                'button--like-counter',
                liked && 'is-active',
              )}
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
                {option} • {resolveLicensePrice(option, track.prices)} ток.
              </button>
            ))}
          </div>

          <div className='row row--between'>
            <strong>Выбрано: {license}</strong>
            <strong>{price} ток.</strong>
          </div>

          <div className='row'>
            <AddToCartButton track={track} license={license} />

            <Button type='button' startIcon={<FiShoppingBag aria-hidden='true' />} onClick={handleBuyNow}>
              Купить сейчас
            </Button>

            <Link className='button button--ghost' to={getTrackPath(track.id)} onClick={onClose}>
              <span className='button__content'>
                <span className='button__label'>Страница трека</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
};



