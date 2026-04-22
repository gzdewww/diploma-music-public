import { useEffect, useMemo, useState } from 'react';
import { IoPeople as FiUsers } from 'react-icons/io5';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { selectFollowedProducerNames } from '@/entities/subscription/model/subscription.selectors';
import { toggleProducerFollow } from '@/entities/subscription/model/subscription.slice';
import { normalizeProducerFollowKey } from '@/entities/subscription/model/subscription.types';
import { selectAllUserProfiles } from '@/entities/user/model/userProfile.selectors';
import {
  findProfileByIdentity,
  verificationStatusLabel,
} from '@/entities/user/model/userProfile.utils';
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
  const dispatch = useAppDispatch();
  const followedProducerNames = useAppSelector(selectFollowedProducerNames);
  const allProfiles = useAppSelector(selectAllUserProfiles);
  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 100, sort: 'popular' });

  useEffect(() => {
    const next = new URLSearchParams();

    if (query.trim()) {
      next.set('q', query.trim());
    }

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [query, searchParams, setSearchParams]);

  const followedKeySet = useMemo(() => {
    return new Set(followedProducerNames.map((name) => normalizeProducerFollowKey(name)));
  }, [followedProducerNames]);

  const profilesById = useMemo(() => {
    return Object.fromEntries(allProfiles.map((profile) => [profile.userId, profile]));
  }, [allProfiles]);

  const producers = useMemo(() => {
    const map = new Map<string, { name: string; tracks: number; likes: number; minPrice: number }>();

    (tracksQuery.data?.items ?? []).forEach((track) => {
      const current = map.get(track.producerDisplayName) ?? {
        name: track.producerDisplayName,
        tracks: 0,
        likes: 0,
        minPrice: track.prices.basic,
      };

      current.tracks += 1;
      current.likes += track.likes;
      current.minPrice = Math.min(current.minPrice, track.prices.basic);
      map.set(track.producerDisplayName, current);
    });

    return Array.from(map.values())
      .filter((producer) => producer.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => b.likes - a.likes)
      .map((producer) => {
        const profile = findProfileByIdentity(profilesById, producer.name);

        return {
          ...producer,
          profile,
        };
      });
  }, [profilesById, query, tracksQuery.data?.items]);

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
            const producerKey = normalizeProducerFollowKey(producer.name);
            const isFollowed = followedKeySet.has(producerKey);

            return (
              <article key={producer.name} className='panel producer-card'>
                <div className='producer-card__head row'>
                  {producer.profile ? (
                    <UserAvatar
                      size='md'
                      className='producer-card__avatar'
                      displayName={producer.profile.displayName}
                      avatarUrl={producer.profile.avatarUrl}
                    />
                  ) : (
                    <span className='producer-card__avatar' aria-hidden='true'>
                      <FiUsers />
                    </span>
                  )}

                  <div>
                    <strong>{producer.profile?.displayName ?? producer.name}</strong>
                    <div className='page__subtitle'>{producer.tracks} треков в каталоге</div>
                    {producer.profile ? (
                      <span className='track-meta-pill'>
                        Верификация: {verificationStatusLabel[producer.profile.verificationStatus]}
                      </span>
                    ) : null}
                  </div>
                </div>

                {producer.profile?.bio ? (
                  <p className='page__subtitle'>{producer.profile.bio}</p>
                ) : null}

                <div className='producer-card__stats'>
                  <span className='track-meta-pill'>Лайки: {producer.likes}</span>
                  <span className='track-meta-pill'>От {producer.minPrice} ток.</span>
                </div>

                <div className='row'>
                  <Button
                    type='button'
                    variant={isFollowed ? 'secondary' : 'ghost'}
                    onClick={() => {
                      dispatch(
                        toggleProducerFollow({
                          producerName: producer.profile?.displayName ?? producer.name,
                          profileUserId: producer.profile?.userId ?? null,
                          source: 'PRODUCERS_PAGE',
                        }),
                      );

                      dispatch(
                        pushNotification({
                          type: 'FOLLOW',
                          title: isFollowed ? 'Подписка отменена' : 'Новая подписка',
                          description: producer.profile?.displayName ?? producer.name,
                          actionPath: getProducerPath(producer.profile?.displayName ?? producer.name),
                          actionLabel: 'Открыть профиль',
                          markAsRead: true,
                        }),
                      );
                    }}
                  >
                    {isFollowed ? 'Вы подписаны' : 'Подписаться'}
                  </Button>

                  <Link className='button button--ghost' to={getProducerPath(producer.name)}>
                    <span className='button__content'>
                      <span className='button__label'>Профиль</span>
                    </span>
                  </Link>

                  <Link className='button button--ghost' to={getProducerCatalogPath(producer.name)}>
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
