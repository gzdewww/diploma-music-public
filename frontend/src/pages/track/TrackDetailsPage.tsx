import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { FiInfo, FiPause, FiPlay, FiShoppingBag, FiUser } from 'react-icons/fi';
import { FaBookmark, FaHeart, FaRegBookmark, FaRegHeart } from 'react-icons/fa';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectIsTrackFavorited, selectIsTrackLiked, selectTrackViewCount } from '@/entities/engagement/model/engagement.selectors';
import { registerTrackView, toggleFavorite, toggleLike } from '@/entities/engagement/model/engagement.slice';
import { selectHasExclusiveSaleForTrack } from '@/entities/order/model/order.selectors';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { useGetCatalogTracksQuery, useGetTrackByIdQuery } from '@/entities/track/api/tracks.api';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import { cn } from '@/shared/lib/cn';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

const licenseDetails: Array<{ id: LicenseType; title: string; rights: string[] }> = [
  {
    id: 'BASIC',
    title: 'Basic',
    rights: ['Некоммерческий и стартовый релиз', 'Ограниченный тираж', 'Без стемов'],
  },
  {
    id: 'PREMIUM',
    title: 'Premium',
    rights: ['Монетизация стриминга', 'Расширенный тираж', 'Стемы по договору'],
  },
  {
    id: 'EXCLUSIVE',
    title: 'Exclusive',
    rights: ['Полная эксклюзивная лицензия', 'Снятие трека с витрины', 'Приоритетная поддержка'],
  },
];

const resolvePrice = (license: LicenseType, prices: { basic: number; premium: number; exclusive: number }) => {
  if (license === 'PREMIUM') return prices.premium;
  if (license === 'EXCLUSIVE') return prices.exclusive;
  return prices.basic;
};

const toRangeStyle = (value: number): CSSProperties => {
  return { '--range-progress': `${value}%` } as CSSProperties;
};

export const TrackDetailsPage = () => {
  const params = useParams<{ trackId: string }>();
  const trackId = params.trackId ?? '';
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [license, setLicense] = useState<LicenseType>('BASIC');
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<Array<{ id: string; author: string; text: string; createdAt: string }>>([]);
  const [showStickySummary, setShowStickySummary] = useState(false);

  const trackQuery = useGetTrackByIdQuery(trackId, { skip: !trackId });
  const relatedQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 12, sort: 'popular' }, { skip: !trackId });

  const { state: playerState, playTrack, seekTo, togglePlayback } = usePlayerController();

  const track = trackQuery.data;
  const relatedTracks = useMemo(
    () => (relatedQuery.data?.items ?? []).filter((item) => item.id !== trackId).slice(0, 6),
    [relatedQuery.data?.items, trackId],
  );

  const liked = useAppSelector(selectIsTrackLiked(trackId));
  const favorited = useAppSelector(selectIsTrackFavorited(trackId));
  const views = useAppSelector(selectTrackViewCount(trackId));
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(trackId));

  useEffect(() => {
    if (trackId) {
      dispatch(registerTrackView(trackId));
    }
  }, [dispatch, trackId]);

  useEffect(() => {
    const onScroll = () => {
      setShowStickySummary(window.scrollY > 380);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (trackQuery.isLoading) {
    return (
      <main className='page'>
        <LoadingState />
      </main>
    );
  }

  if (trackQuery.isError || !track) {
    return (
      <main className='page'>
        <ErrorState message='Трек не найден или временно недоступен.' />
      </main>
    );
  }

  const isUnavailable = track.isArchived || isExclusiveSold;
  const isLongTrackTitle = track.title.trim().length > 34;
  const selectedPrice = resolvePrice(license, track.prices);
  const isCurrentTrackPlaying = playerState.currentTrack?.id === track.id && playerState.status === 'playing';
  const duration = playerState.currentTrack?.id === track.id ? playerState.durationSec : 0;
  const progress = playerState.currentTrack?.id === track.id ? playerState.progressSec : 0;
  const progressPercent = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;

  return (
    <main className='page'>
      {isUnavailable ? (
        <section className='state-banner state-banner--warning'>
          <FiInfo aria-hidden='true' />
          <span>
            {track.isArchived
              ? 'Трек архивирован продюсером и недоступен для новых покупок.'
              : 'Exclusive лицензия уже продана. Дальнейшая покупка недоступна.'}
          </span>
        </section>
      ) : null}

      <section className='track-product-layout'>
        <div className='track-product-layout__main'>
          <header className='page__header'>
            <h1 className={cn('page__title', isLongTrackTitle && 'page__title--compact')}>{track.title}</h1>
            <p className='page__subtitle'>
              {track.producerDisplayName} • {track.bpm} BPM • {track.key}
            </p>
          </header>

          <section className='panel track-hero'>
            <div className='track-hero__media'>
              {track.coverUrl ? (
                <img src={track.coverUrl} alt={`Обложка ${track.title}`} className='track-hero__cover' />
              ) : (
                <div className='track-hero__cover track-hero__cover--fallback'>Нет обложки</div>
              )}
            </div>

            <div className='track-hero__content'>
              <div className='track-social-proof'>
                <span className='track-meta-pill'>Просмотры: {track.likes * 4 + views}</span>
                <span className='track-meta-pill'>{track.genres.join(' • ')}</span>
              </div>

              <div className='row track-hero__actions'>
                <button
                  type='button'
                  className='button button--primary button--icon-only'
                  aria-label={isCurrentTrackPlaying ? 'Трек играет' : 'Воспроизвести превью'}
                  onClick={() => void playTrack(track, [track, ...relatedTracks])}
                >
                  <span className='button__content'>
                    <span className='button__icon'><FiPlay aria-hidden='true' /></span>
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
                    liked && 'is-active'
                  )}
                  aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
                  onClick={() => dispatch(toggleLike(track.id))}
                >
                  <span className='button__content'>
                    <span className='button__icon'>{liked ? <FaHeart aria-hidden='true' /> : <FaRegHeart aria-hidden='true' />}</span>
                    <span className='button__label'>{track.likes + (liked ? 1 : 0)}</span>
                  </span>
                </button>
                <button
                  type='button'
                  className={cn(
                    'button',
                    'button--ghost',
                    'button--icon-only',
                    'button--toggle-icon',
                    'button--toggle-favorite',
                    favorited && 'is-active'
                  )}
                  aria-label={favorited ? 'Убрать из избранного' : 'Добавить в избранное'}
                  onClick={() => dispatch(toggleFavorite(track.id))}
                >
                  <span className='button__content'>
                    <span className='button__icon'>{favorited ? <FaBookmark aria-hidden='true' /> : <FaRegBookmark aria-hidden='true' />}</span>
                  </span>
                </button>
              </div>

              <div className='expanded-player panel'>
                <div className='row row--between'>
                  <strong>Плеер трека</strong>
                  <button
                    type='button'
                    className='button button--ghost button--icon-only'
                    aria-label={isCurrentTrackPlaying ? 'Пауза' : 'Воспроизвести'}
                    onClick={() => void togglePlayback()}
                  >
                    <span className='button__content'>
                      <span className='button__icon'>{isCurrentTrackPlaying ? <FiPause aria-hidden='true' /> : <FiPlay aria-hidden='true' />}</span>
                    </span>
                  </button>
                </div>

                <input
                  className='player-range player-range--timeline'
                  type='range'
                  min={0}
                  max={Math.max(1, duration)}
                  step={0.01}
                  value={Math.min(progress, duration)}
                  style={toRangeStyle(progressPercent)}
                  onInput={(event) => seekTo(Number((event.target as HTMLInputElement).value))}
                  aria-label='Позиция трека'
                />

                <div className='row row--between'>
                  <small className='page__subtitle'>Прогресс: {Math.floor(progress)} сек.</small>
                  <small className='page__subtitle'>Длительность: {Math.floor(duration)} сек.</small>
                </div>
              </div>
            </div>
          </section>

          <section className='panel'>
            <h2 className='page-section__title'>Лицензии и права</h2>
            <div className='license-grid'>
              {licenseDetails.map((option) => {
                const isActive = license === option.id;
                const price = resolvePrice(option.id, track.prices);

                return (
                  <article
                    key={option.id}
                    className={`license-card ${isActive ? 'license-card--active' : ''}`}
                    onClick={() => setLicense(option.id)}
                  >
                    <div className='row row--between'>
                      <strong className='license-card__title'>{option.title}</strong>
                      <strong className='license-card__price'>{price} ток.</strong>
                    </div>
                    <ul className='license-card__rights'>
                      {option.rights.map((right) => (
                        <li key={right}>{right}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <div className='license-explain panel'>
              <strong>Как выбрать лицензию</strong>
              <p className='page__subtitle'>
                Basic для теста идеи, Premium для коммерческого релиза, Exclusive для полного эксклюзива.
              </p>
            </div>
          </section>

          <section className='panel'>
            <h2 className='page-section__title'>Метаданные</h2>
            <div className='track-card__meta'>
              {track.genres.map((genre) => (
                <span key={genre} className='track-meta-pill'>{genre}</span>
              ))}
              {track.tags.map((tag) => (
                <span key={tag} className='track-meta-pill'>#{tag}</span>
              ))}
              <span className='track-meta-pill'>BPM {track.bpm}</span>
              <span className='track-meta-pill'>Key {track.key}</span>
            </div>
          </section>

          <section className='panel producer-compact'>
            <div className='row'>
              <span className='producer-compact__avatar'>
                <FiUser aria-hidden='true' />
              </span>
              <div>
                <strong>{track.producerDisplayName}</strong>
                <p className='page__subtitle'>Продюсер • Верифицированный профиль продюсера</p>
              </div>
            </div>
            <Link className='button button--ghost' to={`/catalog?q=${encodeURIComponent(track.producerDisplayName)}`}>
              <span className='button__content'><span className='button__label'>Другие треки автора</span></span>
            </Link>
          </section>

          <section className='panel'>
            <h2 className='page-section__title'>Похожие треки</h2>
            <div className='related-track-row'>
              {relatedTracks.map((item) => (
                <Link key={item.id} className='related-track-card' to={`/tracks/${item.id}`}>
                  <strong>{item.title}</strong>
                  <div className='page__subtitle'>{item.producerDisplayName}</div>
                  <span>{item.prices.basic} ток.</span>
                </Link>
              ))}
            </div>
          </section>

          <section className='panel'>
            <h2 className='page-section__title'>Комментарии</h2>
            <form
              className='grid'
              onSubmit={(event) => {
                event.preventDefault();
                if (!comment.trim()) {
                  return;
                }
                setComments((prev) => [
                  {
                    id: `comment-${Date.now()}`,
                    author: 'Вы',
                    text: comment.trim(),
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
                setComment('');
              }}
            >
              <textarea
                className='textarea'
                value={comment}
                placeholder='Оставьте комментарий по треку...'
                onChange={(event) => setComment(event.target.value)}
              />
              <button type='submit' className='button button--primary'>
                <span className='button__content'><span className='button__label'>Отправить</span></span>
              </button>
            </form>

            <div className='grid' style={{ marginTop: '16px' }}>
              {comments.length === 0 ? <p className='page__subtitle'>Комментариев пока нет.</p> : null}
              {comments.map((item) => (
                <article key={item.id} className='comment-item'>
                  <strong>{item.author}</strong>
                  <p>{item.text}</p>
                  <small className='page__subtitle'>{new Date(item.createdAt).toLocaleString('ru-RU')}</small>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className='track-product-layout__aside'>
          <section className='panel purchase-panel'>
            <h3>Покупка</h3>
            <p className='page__subtitle'>Выбрана лицензия: {license}</p>
            <strong className='purchase-panel__price'>{selectedPrice} ток.</strong>

            <div className='grid'>
              <button
                type='button'
                className='button button--secondary'
                disabled={isUnavailable}
                onClick={() =>
                  dispatch(
                    addCartItem({
                      trackId: track.id,
                      title: track.title,
                      producerDisplayName: track.producerDisplayName,
                      license,
                      price: selectedPrice,
                    }),
                  )
                }
              >
                <span className='button__content'>
                  <span className='button__label'>Добавить в корзину</span>
                </span>
              </button>

              <button
                type='button'
                className='button button--primary'
                disabled={isUnavailable}
                onClick={() => {
                  dispatch(
                    addCartItem({
                      trackId: track.id,
                      title: track.title,
                      producerDisplayName: track.producerDisplayName,
                      license,
                      price: selectedPrice,
                    }),
                  );
                  navigate('/checkout');
                }}
              >
                <span className='button__content'>
                  <span className='button__icon'><FiShoppingBag aria-hidden='true' /></span>
                  <span className='button__label'>Купить сейчас</span>
                </span>
              </button>
            </div>
          </section>
        </aside>
      </section>

      {showStickySummary ? (
        <div className='sticky-summary-bar'>
          <div className='page row row--between'>
            <div>
              <strong>{track.title}</strong>
              <small className='page__subtitle'>{license} • {selectedPrice} ток.</small>
            </div>
            <button
              type='button'
              className='button button--primary'
              disabled={isUnavailable}
              onClick={() => navigate('/checkout')}
            >
              <span className='button__content'>
                <span className='button__label'>Купить</span>
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
};












