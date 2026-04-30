import {
  IoBookmark as FaBookmark,
  IoBookmark as FaRegBookmark,
  IoEye as FiEye,
  IoExpandSharp,
  IoHeart as FaHeart,
  IoHeart as FaRegHeart,
} from 'react-icons/io5';
import { PiPauseFill as FaPauseCircle, PiPlayFill as FaPlayCircle } from 'react-icons/pi';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { getAlbumPath, getProducerPath } from '@/shared/lib/marketplaceLinks';
import type { TrackSummary } from '@/entities/track/model/track.types';

interface TrackHeroProps {
  track: TrackSummary;
  likesCount: number;
  viewsCount: number;
  liked: boolean;
  favorited: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onToggleLike: () => void;
  onToggleFavorite: () => void;
  onOpenCover?: () => void;
}

export const TrackHero = ({
  track,
  likesCount,
  viewsCount,
  liked,
  favorited,
  isPlaying,
  onTogglePlay,
  onToggleLike,
  onToggleFavorite,
  onOpenCover,
}: TrackHeroProps) => {
  return (
    <section className='track-scene'>
      <div className='track-scene__media'>
        <div className='track-scene__halo' aria-hidden='true' />

        <div className='track-scene__cover-wrap'>
          {track.coverUrl ? (
            <button
              type='button'
              className='track-scene__cover-button'
              aria-label='Открыть обложку'
              onClick={onOpenCover}
            >
              <img src={track.coverUrl} alt={`Обложка ${track.title}`} className='track-scene__cover' />

              <span className='track-scene__cover-overlay' aria-hidden='true'>
                <IoExpandSharp />
              </span>
            </button>
          ) : (
            <div className='track-scene__cover track-scene__cover--fallback'>Нет обложки</div>
          )}
        </div>
      </div>

      <div className='track-scene__identity'>
        <span className='track-scene__eyebrow'>Сцена трека</span>

        <div className='track-scene__title-wrap'>
          <h1 className={cn('page__title', track.title.trim().length > 34 && 'page__title--compact')}>
            {track.title}
          </h1>

          <p className='page__subtitle'>
            <Link className='track-scene__link' to={getProducerPath(track.producerDisplayName)}>
              {track.producerDisplayName}
            </Link>
            {' '}• {track.bpm} BPM • {track.key}
            {track.album ? (
              <>
                {' '}•{' '}
                <Link className='track-scene__link' to={getAlbumPath(track.album)}>
                  {track.album}
                </Link>
              </>
            ) : null}
          </p>
        </div>

        <div className='track-scene__social'>
          <span className='track-meta-pill track-meta-pill--social' aria-label={`Просмотры: ${viewsCount}`}>
            <FiEye aria-hidden='true' />
            {viewsCount}
          </span>
          <span className='track-meta-pill'>от {track.prices.basic} ток.</span>
        </div>

        <div className='track-scene__tags'>
          {track.genres.map((genre) => (
            <span key={genre} className='track-scene__tag'>
              {genre}
            </span>
          ))}
        </div>

        <div className='row track-scene__actions'>
          <button
            type='button'
            className='button button--primary'
            aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
            onClick={onTogglePlay}
          >
            <span className='button__content'>
              <span className='button__icon'>
                {isPlaying ? <FaPauseCircle aria-hidden='true' /> : <FaPlayCircle aria-hidden='true' />}
              </span>
              <span className='button__label'>{isPlaying ? 'Пауза' : 'Слушать'}</span>
            </span>
          </button>

          <button
            type='button'
            className={cn(
              'button',
              'button--ghost',
              'button--toggle-text',
              'button--toggle-like',
              'button--like-counter',
              liked && 'is-active',
            )}
            aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
            onClick={onToggleLike}
          >
            <span className='button__content'>
              <span className='button__icon'>
                {liked ? <FaHeart aria-hidden='true' /> : <FaRegHeart aria-hidden='true' />}
              </span>
              <span className='button__label'>{likesCount}</span>
            </span>
          </button>

          <button
            type='button'
            className={cn(
              'button',
              'button--ghost',
              'button--toggle-text',
              'button--toggle-favorite',
              'button--favorite-counter',
              favorited && 'is-active',
            )}
            aria-label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
            onClick={onToggleFavorite}
          >
            <span className='button__content'>
              <span className='button__icon'>
                {favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}
              </span>
              <span className='button__label'>{favorited ? 1 : 0}</span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};




