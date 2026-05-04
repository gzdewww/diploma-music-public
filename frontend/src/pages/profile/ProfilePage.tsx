import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { useGetMyFavoritesQuery } from '@/entities/engagement/api/engagement.api';
import { useGetLicensesQuery } from '@/entities/license/api/licenses.api';
import { useGetOrdersQuery } from '@/entities/order/api/orders.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { changeTokenBalanceBy } from '@/entities/session/model/session.slice';
import {
  useCreateSubscriptionMutation,
  useDeleteSubscriptionMutation,
  useGetSubscriptionsQuery,
} from '@/entities/subscription/api/subscriptions.api';
import { useGetTransactionsQuery, useTopUpMutation } from '@/entities/transaction/api/transactions.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import type { TrackSummary } from '@/entities/track/model/track.types';
import {
  useGetPublicUserProfileQuery,
  useRequestUserVerificationMutation,
  useReviewUserVerificationMutation,
  useUpdateUserProfileMutation,
} from '@/entities/user/api/users.api';
import { selectSessionUserProfile } from '@/entities/user/model/userProfile.selectors';
import type {
  ReviewVerificationRequest,
  UserProfile,
  UserProfilePatch,
} from '@/entities/user/model/userProfile.types';
import { normalizeProfileIdentity } from '@/entities/user/model/userProfile.utils';
import {
  buildProfileRoute,
  profileModeTitle,
  resolveProfileIdentity,
  resolveProfileRouteMode,
} from '@/pages/profile/model/profileMode';
import { CabinetProfileSection } from '@/pages/profile/ui/CabinetProfileSection';
import { ProducerProfileSection } from '@/pages/profile/ui/ProducerProfileSection';
import { PublicProfileSection } from '@/pages/profile/ui/PublicProfileSection';
import { cn } from '@/shared/lib/cn';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

const buildIdentityMatchers = (identity: string, profile: UserProfile | null) => {
  const values = [identity, profile?.displayName ?? '', ...(profile?.aliases ?? [])]
    .map((value) => normalizeProfileIdentity(value))
    .filter(Boolean);

  return new Set(values);
};

const filterTracksByIdentity = (
  tracks: TrackSummary[],
  identity: string,
  profile: UserProfile | null,
) => {
  const matchers = buildIdentityMatchers(identity, profile);

  if (matchers.size === 0) {
    return [];
  }

  return tracks.filter((track) => matchers.has(normalizeProfileIdentity(track.producerDisplayName)));
};

const resolveFollowId = (profile: UserProfile | null, tracks: TrackSummary[]) => {
  return profile?.userId ?? tracks.find((track) => track.producerId)?.producerId ?? null;
};

export const ProfilePage = () => {
  const [searchParams] = useSearchParams();
  const params = useParams<{ mode?: string; profileId?: string }>();
  const dispatch = useAppDispatch();

  const profileMode = resolveProfileRouteMode(params.mode, searchParams.get('view'));
  const requestedIdentity = resolveProfileIdentity(params.profileId, searchParams.get('user'));

  const sessionUser = useAppSelector(selectSessionUser);
  const sessionProfile = useAppSelector(selectSessionUserProfile);
  const targetBuyerId = sessionUser?.id ?? '';

  const [topUpStatus, setTopUpStatus] = useState<string | null>(null);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<string | null>(null);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);

  const [updateProfile, updateProfileState] = useUpdateUserProfileMutation();
  const [requestVerification, requestVerificationState] = useRequestUserVerificationMutation();
  const [reviewVerification, reviewVerificationState] = useReviewUserVerificationMutation();
  const [topUp] = useTopUpMutation();
  const [createSubscription] = useCreateSubscriptionMutation();
  const [deleteSubscription] = useDeleteSubscriptionMutation();

  const licensesQuery = useGetLicensesQuery({ targetBuyerId }, { skip: !targetBuyerId });
  const ordersQuery = useGetOrdersQuery({ targetBuyerId }, { skip: !targetBuyerId });
  const transactionsQuery = useGetTransactionsQuery(targetBuyerId, { skip: !targetBuyerId });
  const { data: favoriteTrackIds = [] } = useGetMyFavoritesQuery(undefined, { skip: !sessionUser });
  const { data: subscriptions = [] } = useGetSubscriptionsQuery(
    { targetBuyerId },
    { skip: !targetBuyerId },
  );

  const producerIdentity =
    requestedIdentity ||
    (profileMode === 'producer'
      ? sessionProfile?.displayName ?? sessionUser?.displayName ?? ''
      : '');
  const publicProfileQuery = useGetPublicUserProfileQuery(requestedIdentity, {
    skip: !requestedIdentity,
  });
  const producerProfileQuery = useGetPublicUserProfileQuery(producerIdentity, {
    skip: !producerIdentity,
  });

  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 250, sort: 'popular' });
  const allTracks = useMemo(() => tracksQuery.data?.items ?? [], [tracksQuery.data?.items]);

  const buyerLicenses = useMemo(() => {
    return [...(licensesQuery.data ?? [])].sort((a, b) => +new Date(b.issuedAt) - +new Date(a.issuedAt));
  }, [licensesQuery.data]);

  const myPurchases = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const purchasedTrackCount = useMemo(() => {
    const ids = new Set<string>();

    buyerLicenses.forEach((license) => {
      ids.add(license.trackId);
    });

    return ids.size;
  }, [buyerLicenses]);

  const favoriteTracks = useMemo(() => {
    if (allTracks.length === 0 || favoriteTrackIds.length === 0) {
      return [];
    }

    const favoriteSet = new Set(favoriteTrackIds);
    return allTracks.filter((track) => favoriteSet.has(track.id));
  }, [allTracks, favoriteTrackIds]);

  const buyerTransactions = useMemo(() => {
    return [...(transactionsQuery.data ?? [])].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [transactionsQuery.data]);

  const publicProfile = publicProfileQuery.data ?? null;
  const producerProfile = producerProfileQuery.data ?? null;

  const producerTracks = useMemo(() => {
    return filterTracksByIdentity(allTracks, producerIdentity, producerProfile);
  }, [allTracks, producerIdentity, producerProfile]);

  const publicTracks = useMemo(() => {
    return filterTracksByIdentity(allTracks, requestedIdentity, publicProfile).slice(0, 12);
  }, [allTracks, requestedIdentity, publicProfile]);

  const producerFeaturedTracks = useMemo(() => {
    return [...producerTracks].sort((a, b) => b.likes - a.likes).slice(0, 6);
  }, [producerTracks]);

  const producerTotalLikes = useMemo(() => {
    return producerTracks.reduce((acc, track) => acc + track.likes, 0);
  }, [producerTracks]);

  const producerAverageBpm = useMemo(() => {
    if (producerTracks.length === 0) {
      return 0;
    }

    const total = producerTracks.reduce((acc, track) => acc + track.bpm, 0);
    return Math.round(total / producerTracks.length);
  }, [producerTracks]);

  const producerGenres = useMemo(() => {
    const counts = new Map<string, number>();

    producerTracks.forEach((track) => {
      track.genres.forEach((genre) => {
        counts.set(genre, (counts.get(genre) ?? 0) + 1);
      });
    });

    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [producerTracks]);

  const producerAlbums = useMemo(() => {
    const albums = producerTracks
      .map((track) => track.album)
      .filter((album): album is string => Boolean(album));

    return [...new Set(albums)];
  }, [producerTracks]);

  const followedProducerIds = useMemo(() => {
    return new Set(subscriptions.map((entry) => entry.profileUserId).filter(Boolean));
  }, [subscriptions]);

  const publicFollowId = resolveFollowId(publicProfile, publicTracks);
  const producerFollowId = resolveFollowId(producerProfile, producerTracks);
  const isFollowingPublic = publicFollowId ? followedProducerIds.has(publicFollowId) : false;
  const isFollowingProducer = producerFollowId ? followedProducerIds.has(producerFollowId) : false;

  const handleToggleFollow = (producerId: string | null, isFollowing: boolean) => {
    if (!producerId || !sessionUser || sessionUser.id === producerId) {
      return;
    }

    if (isFollowing) {
      void deleteSubscription({ producerId });
      return;
    }

    void createSubscription({ producerId });
  };

  const handleTopUp = async (amount: number) => {
    if (!sessionUser || amount <= 0) {
      return;
    }

    try {
      const transaction = await topUp({
        userId: sessionUser.id,
        amount,
        note: 'Balance top-up',
      }).unwrap();

      dispatch(changeTokenBalanceBy(Number(transaction.amount)));
      setTopUpStatus(`Баланс пополнен на ${amount} ток.`);
    } catch {
      setTopUpStatus('Не удалось пополнить баланс. Повторите попытку.');
    }
  };

  const handleSaveProfile = async (patch: UserProfilePatch) => {
    if (!sessionUser) {
      return;
    }

    setProfileSaveError(null);
    setProfileSaveSuccess(null);

    try {
      await updateProfile({ userId: sessionUser.id, patch }).unwrap();
      setProfileSaveSuccess('Профиль сохранен.');
    } catch {
      setProfileSaveError('Не удалось сохранить профиль. Повторите попытку.');
    }
  };

  const handleRequestVerification = async (userId: string) => {
    try {
      await requestVerification({ userId }).unwrap();
    } catch {
      // Mutation state is rendered by profile sections.
    }
  };

  const handleReviewVerification = async (payload: ReviewVerificationRequest) => {
    try {
      await reviewVerification(payload).unwrap();
    } catch {
      // Mutation state is rendered by profile sections.
    }
  };

  const publicTabTarget = buildProfileRoute('public', publicProfile?.displayName || requestedIdentity || undefined);
  const producerTabTarget = buildProfileRoute(
    'producer',
    producerProfile?.displayName || producerIdentity || sessionProfile?.displayName || undefined,
  );

  const isCatalogLoading = tracksQuery.isLoading;
  const isCatalogError = tracksQuery.isError;

  return (
    <main className='page profile-page'>
      <header className='page__header'>
        <h1 className='page__title'>{profileModeTitle[profileMode]}</h1>
        <p className='page__subtitle'>Кабинет, публичная страница и витрина автора.</p>
      </header>

      <nav className='profile-mode-tabs' aria-label='Режимы профиля'>
        <Link
          className={cn('profile-mode-tab', profileMode === 'cabinet' && 'profile-mode-tab--active')}
          to={sessionUser ? buildProfileRoute('cabinet') : '/login'}
        >
          Мой кабинет
        </Link>
        <Link
          className={cn('profile-mode-tab', profileMode === 'public' && 'profile-mode-tab--active')}
          to={publicTabTarget}
        >
          Публичный
        </Link>
        <Link
          className={cn('profile-mode-tab', profileMode === 'producer' && 'profile-mode-tab--active')}
          to={producerTabTarget}
        >
          Продюсер
        </Link>
      </nav>

      {profileMode === 'cabinet' ? (
        !sessionUser || !sessionProfile ? (
          <EmptyState
            title='Сессия не найдена'
            description='Войдите в аккаунт, чтобы открыть личный кабинет.'
          />
        ) : (
          <CabinetProfileSection
            sessionUser={sessionUser}
            profile={sessionProfile}
            favoriteTrackIds={favoriteTrackIds}
            myPurchases={myPurchases}
            buyerLicenses={buyerLicenses}
            buyerTransactions={buyerTransactions}
            favoriteTracks={favoriteTracks}
            purchasedTrackCount={purchasedTrackCount}
            topUpStatus={topUpStatus}
            isCatalogLoading={isCatalogLoading}
            isCatalogError={isCatalogError}
            isProfileSaving={updateProfileState.isLoading}
            isRequestingVerification={requestVerificationState.isLoading}
            profileSaveError={profileSaveError}
            profileSaveSuccess={profileSaveSuccess}
            onTopUp={handleTopUp}
            onSaveProfile={handleSaveProfile}
            onRequestVerification={() => handleRequestVerification(sessionProfile.userId)}
          />
        )
      ) : null}

      {profileMode === 'public' ? (
        publicProfileQuery.isLoading ? (
          <LoadingState message='Загружаем публичный профиль...' />
        ) : (
          <PublicProfileSection
            profile={publicProfile}
            hasIdentity={Boolean(requestedIdentity)}
            tracks={publicTracks}
            isCatalogLoading={isCatalogLoading}
            isCatalogError={isCatalogError}
            isFollowing={isFollowingPublic}
            onToggleFollow={() => handleToggleFollow(publicFollowId, isFollowingPublic)}
          />
        )
      ) : null}

      {profileMode === 'producer' ? (
        producerProfileQuery.isLoading ? (
          <LoadingState message='Загружаем профиль продюсера...' />
        ) : producerProfile ? (
          <ProducerProfileSection
            profile={producerProfile}
            producerTracks={producerTracks}
            producerFeaturedTracks={producerFeaturedTracks}
            producerGenres={producerGenres}
            producerAlbums={producerAlbums}
            producerTotalLikes={producerTotalLikes}
            producerAverageBpm={producerAverageBpm}
            isOwner={Boolean(sessionUser && sessionUser.id === producerProfile.userId)}
            canModerateVerification={Boolean(
              sessionUser && (sessionUser.role === 'ADMIN' || sessionUser.role === 'MODERATOR'),
            )}
            isFollowing={isFollowingProducer}
            isVerificationBusy={requestVerificationState.isLoading || reviewVerificationState.isLoading}
            isCatalogLoading={isCatalogLoading}
            isCatalogError={isCatalogError}
            onToggleFollow={() => handleToggleFollow(producerFollowId, isFollowingProducer)}
            onRequestVerification={() => {
              void handleRequestVerification(producerProfile.userId);
            }}
            onReviewVerification={(payload) => {
              void handleReviewVerification(payload);
            }}
          />
        ) : (
          <EmptyState
            title='Профиль продюсера не найден'
            description='Укажите существующий идентификатор профиля или откройте свой профиль из кабинета.'
          />
        )
      ) : null}
    </main>
  );
};
