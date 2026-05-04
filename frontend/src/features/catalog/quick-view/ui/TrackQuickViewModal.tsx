import { useMemo, useState } from 'react';
import { IoBagHandleSharp as FiShoppingBag, IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { IoBookmark as FaBookmark, IoBookmark as FaRegBookmark, IoHeart as FaHeart, IoHeart as FaRegHeart } from 'react-icons/io5';
import { PiPauseFill as FaPauseCircle, PiPlayFill as FaPlayCircle } from 'react-icons/pi';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import {
  useGetMyFavoritesQuery,
  useGetMyLikesQuery,
  useSetTrackFavoriteMutation,
  useSetTrackLikedMutation,
} from '@/entities/engagement/api/engagement.api';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { cn } from '@/shared/lib/cn';
import { getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import { resolveLicensePrice } from '@/widgets/track-product/model/licenseComparison';

interface TrackQuickViewModalProps {
  track: TrackSummary | null;
  onClose: () => void;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const QuickViewCoverFacts = ({ track }: { track: TrackSummary }) => (
  <span className='track-cover-facts quick-view__cover-facts' aria-label='Метаданные трека'>
    <span>{track.genres[0] ?? 'Жанр'}</span>
    <span>{track.bpm} BPM</span>
    <span>{track.key}</span>
    <span>{dateFormatter.format(new Date(track.createdAt))}</span>
    {track.album ? <span>{track.album}</span> : null}
  </span>
);

export const TrackQuickViewModal = ({ track, onClose }: TrackQuickViewModalProps) => {
  const [license, setLicense] = useState<LicenseType>('BASIC');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { playTrack, state, togglePlayback } = usePlayerController({ enableLifecycle: false });

  const sessionUser = useAppSelector(selectSessionUser);
  const { data: likedTrackIds = [] } = useGetMyLikesQuery(undefined, { skip: !sessionUser });
  const { data: favoriteTrackIds = [] } = useGetMyFavoritesQuery(undefined, { skip: !sessionUser });
  const [setTrackLiked] = useSetTrackLikedMutation();
  const [setTrackFavorite] = useSetTrackFavoriteMutation();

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
  const liked = likedTrackIds.includes(track.id);
  const favorited = favoriteTrackIds.includes(track.id);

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
          <QuickViewCoverFacts track={track} />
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
              disabled={!sessionUser}
              onClick={() => void setTrackLiked({ trackId: track.id, liked: !liked })}
            >
              {track.likes}
            </Button>

            <Button
              type='button'
              variant='ghost'
              className={cn(
                'button--toggle-text',
                'button--toggle-favorite',
                'button--favorite-counter',
                favorited && 'is-active',
              )}
              startIcon={favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}
              aria-label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
              disabled={!sessionUser}
              onClick={() => void setTrackFavorite({ trackId: track.id, favorite: !favorited })}
            >
              {favorited ? 1 : 0}
            </Button>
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



