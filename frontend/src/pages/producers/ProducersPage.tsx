import { useEffect, useMemo, useState } from 'react';
import { IoPeople as FiUsers } from 'react-icons/io5';
import { Link, useSearchParams } from 'react-router-dom';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import {
  useCreateSubscriptionMutation,
  useDeleteSubscriptionMutation,
  useGetSubscriptionsQuery,
} from '@/entities/subscription/api/subscriptions.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectAllUserProfiles } from '@/entities/user/model/userProfile.selectors';
import { findProfileByIdentity, verificationStatusLabel } from '@/entities/user/model/userProfile.utils';
import { useAppSelector } from '@/app/providers/store/hooks';
import { getProducerCatalogPath, getProducerPath } from '@/shared/lib/marketplaceLinks';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const ProducersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const sessionUser = useAppSelector(selectSessionUser);
  const allProfiles = useAppSelector(selectAllUserProfiles);
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' });
  const { data: subscriptions = [] } = useGetSubscriptionsQuery(
    { targetBuyerId: sessionUser?.id ?? '' },
    { skip: !sessionUser },
  );
  const [createSubscription, createSubscriptionState] = useCreateSubscriptionMutation();
  const [deleteSubscription, deleteSubscriptionState] = useDeleteSubscriptionMutation();

  useEffect(() => {
    const next = new URLSearchParams();

    if (query.trim()) {
      next.set('q', query.trim());
    }

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [query, searchParams, setSearchParams]);

  const subscribedProducerIds = useMemo(() => {
    return new Set(subscriptions.map((subscription) => subscription.profileUserId).filter(Boolean));
  }, [subscriptions]);

  const profilesById = useMemo(() => {
    return Object.fromEntries(allProfiles.map((profile) => [profile.userId, profile]));
  }, [allProfiles]);

  const producers = useMemo(() => {
    const map = new Map<string, { id: string | null; name: string; tracks: number; likes: number; minPrice: number }>();

    (tracksQuery.data?.items ?? []).forEach((track) => {
      const key = track.producerId ?? track.producerDisplayName;
      const current = map.get(key) ?? {
        id: track.producerId ?? null,
        name: track.producerDisplayName,
        tracks: 0,
        likes: 0,
        minPrice: track.prices.basic,
      };

      current.tracks += 1;
      current.likes += track.likes;
      current.minPrice = Math.min(current.minPrice, track.prices.basic);
      map.set(key, current);
    });

    return Array.from(map.values())
      .filter((producer) => producer.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => b.likes - a.likes)
      .map((producer) => ({
        ...producer,
        profile: producer.id
          ? profilesById[producer.id] ?? findProfileByIdentity(profilesById, producer.name)
          : findProfileByIdentity(profilesById, producer.name),
      }));
  }, [profilesById, query, tracksQuery.data?.items]);

  const isSubscriptionBusy = createSubscriptionState.isLoading || deleteSubscriptionState.isLoading;

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Продюсеры</h1>
        <p className='page__subtitle'>Открывайте авторов, подписывайтесь и переходите к их публичным профилям.</p>
      </header>

      <section className='panel'>
        <Input
          aria-label='Поиск продюсеров'
          placeholder='Введите имя продюсера'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </section>

      {tracksQuery.isLoading ? <LoadingState message='Загружаем список продюсеров...' /> : null}
      {tracksQuery.isError ? <ErrorState message='Не удалось загрузить продюсеров.' /> : null}

      {!tracksQuery.isLoading && producers.length === 0 ? (
        <EmptyState title='Продюсеры не найдены' description='Попробуйте изменить поисковый запрос.' />
      ) : null}

      {producers.length > 0 ? (
        <section className='producer-grid'>
          {producers.map((producer) => {
            const displayName = producer.profile?.displayName ?? producer.name;
            const producerId = producer.profile?.userId ?? producer.id;
            const isFollowed = producerId ? subscribedProducerIds.has(producerId) : false;

            return (
              <article key={producerId ?? producer.name} className='panel producer-card'>
                <div className='producer-card__head row'>
                  {producer.profile ? (
                    <UserAvatar
                      size='md'
                      className='producer-card__avatar'
                      displayName={displayName}
                      avatarUrl={producer.profile.avatarUrl}
                    />
                  ) : (
                    <span className='producer-card__avatar' aria-hidden='true'>
                      <FiUsers />
                    </span>
                  )}

                  <div>
                    <strong>{displayName}</strong>
                    <div className='page__subtitle'>{producer.tracks} треков в каталоге</div>
                    {producer.profile ? (
                      <span className='track-meta-pill'>
                        Верификация: {verificationStatusLabel[producer.profile.verificationStatus]}
                      </span>
                    ) : null}
                  </div>
                </div>

                {producer.profile?.bio ? <p className='page__subtitle'>{producer.profile.bio}</p> : null}

                <div className='producer-card__stats'>
                  <span className='track-meta-pill'>Лайки: {producer.likes}</span>
                  <span className='track-meta-pill'>От {producer.minPrice} ток.</span>
                </div>

                <div className='row'>
                  <Button
                    type='button'
                    variant={isFollowed ? 'secondary' : 'ghost'}
                    disabled={!sessionUser || !producerId || sessionUser.id === producerId || isSubscriptionBusy}
                    onClick={() => {
                      if (!producerId) {
                        return;
                      }
                      if (isFollowed) {
                        void deleteSubscription({ producerId });
                        return;
                      }
                      void createSubscription({ producerId });
                    }}
                  >
                    {isFollowed ? 'Вы подписаны' : 'Подписаться'}
                  </Button>

                  <Link className='button button--ghost' to={getProducerPath(displayName)}>
                    <span className='button__content'>
                      <span className='button__label'>Профиль</span>
                    </span>
                  </Link>

                  <Link className='button button--ghost' to={getProducerCatalogPath(displayName)}>
                    <span className='button__content'>
                      <span className='button__label'>Смотреть треки</span>
                    </span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </main>
  );
};
