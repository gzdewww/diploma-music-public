import { useEffect, useMemo, useState } from 'react';
import { IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { useGetLicensesQuery } from '@/entities/license/api/licenses.api';
import {
  selectLicensesByBuyer,
  selectPurchases,
  selectTransactionsByUserDisplayName,
  selectTransactionsByUserId,
} from '@/entities/order/model/order.selectors';
import { addTransactions } from '@/entities/order/model/order.slice';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import type { TransactionRecord } from '@/entities/order/model/order.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { changeTokenBalanceBy } from '@/entities/session/model/session.slice';
import { selectFollowedProducerNames } from '@/entities/subscription/model/subscription.selectors';
import { toggleProducerFollow } from '@/entities/subscription/model/subscription.slice';
import { normalizeProducerFollowKey } from '@/entities/subscription/model/subscription.types';
import { useTopUpMutation } from '@/entities/transaction/api/transactions.api';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import type { TrackSummary } from '@/entities/track/model/track.types';
import {
  useRequestUserVerificationMutation,
  useReviewUserVerificationMutation,
  useUpdateUserProfileMutation,
} from '@/entities/user/api/users.api';
import {
  selectSessionUserProfile,
  selectUserProfileByIdentity,
} from '@/entities/user/model/userProfile.selectors';
import { upsertUserProfile } from '@/entities/user/model/userProfile.slice';
import type {
  ReviewVerificationRequest,
  UserProfile,
  UserProfilePatch,
} from '@/entities/user/model/userProfile.types';
import {
  buildFallbackProfile,
  normalizeProfileIdentity,
} from '@/entities/user/model/userProfile.utils';
import { selectFavoriteTrackIds } from '@/entities/engagement/model/engagement.selectors';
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

  return tracks.filter((track) => {
    return matchers.has(normalizeProfileIdentity(track.producerDisplayName));
  });
};

const ensureFallbackProfile = (
  identity: string,
  profile: UserProfile | null,
  role: 'BUYER' | 'PRODUCER',
) => {
  if (profile) {
    return profile;
  }

  if (!identity.trim()) {
    return null;
  }

  return buildFallbackProfile(identity, role);
};

export const ProfilePage = () => {
  const [searchParams] = useSearchParams();
  const params = useParams<{ mode?: string; profileId?: string }>();
  const dispatch = useAppDispatch();

  const profileMode = resolveProfileRouteMode(params.mode, searchParams.get('view'));
  const requestedIdentity = resolveProfileIdentity(params.profileId, searchParams.get('user'));

  const sessionUser = useAppSelector(selectSessionUser);
  const sessionProfile = useAppSelector(selectSessionUserProfile);
  const favoriteTrackIds = useAppSelector(selectFavoriteTrackIds);
  const purchases = useAppSelector(selectPurchases);
  const followedProducerNames = useAppSelector(selectFollowedProducerNames);
  const followedProducerKeySet = useMemo(() => {
    return new Set(followedProducerNames.map((name) => normalizeProducerFollowKey(name)));
  }, [followedProducerNames]);

  const targetBuyerId = sessionUser?.id ?? '';
  const buyerName = sessionUser?.displayName ?? '';

  const localBuyerLicenses = useAppSelector(selectLicensesByBuyer(targetBuyerId));
  const buyerTransactionsById = useAppSelector(selectTransactionsByUserId(targetBuyerId));
  const buyerTransactionsByDisplayName = useAppSelector(selectTransactionsByUserDisplayName(buyerName));

  const [topUpStatus, setTopUpStatus] = useState<string | null>(null);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<string | null>(null);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);

  const [updateProfile, updateProfileState] = useUpdateUserProfileMutation();
  const [requestVerification, requestVerificationState] = useRequestUserVerificationMutation();
  const [reviewVerification, reviewVerificationState] = useReviewUserVerificationMutation();
  const [topUp] = useTopUpMutation();
  const licensesQuery = useGetLicensesQuery({ targetBuyerId }, { skip: !targetBuyerId });

  const tracksQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 250, sort: 'popular' });
  const allTracks = useMemo(() => tracksQuery.data?.items ?? [], [tracksQuery.data?.items]);

  const buyerLicenses = useMemo(() => {
    const map = new Map<string, typeof localBuyerLicenses[number]>();

    localBuyerLicenses.forEach((license) => {
      map.set(license.id, license);
    });

    (licensesQuery.data ?? []).forEach((license) => {
      map.set(license.id, license);
    });

    return Array.from(map.values()).sort((a, b) => +new Date(b.issuedAt) - +new Date(a.issuedAt));
  }, [licensesQuery.data, localBuyerLicenses]);

  const myPurchases = useMemo(() => {
    if (!sessionUser) {
      return [];
    }

    return purchases.filter((purchase) => purchase.buyerId === sessionUser.id);
  }, [purchases, sessionUser]);

  const purchasedTrackCount = useMemo(() => {
    const ids = new Set<string>();

    myPurchases.forEach((purchase) => {
      purchase.items.forEach((item) => {
        ids.add(item.trackId);
      });
    });

    return ids.size;
  }, [myPurchases]);

  const favoriteTracks = useMemo(() => {
    if (allTracks.length === 0 || favoriteTrackIds.length === 0) {
      return [];
    }

    const favoriteSet = new Set(favoriteTrackIds);
    return allTracks.filter((track) => favoriteSet.has(track.id));
  }, [allTracks, favoriteTrackIds]);

  const buyerTransactions = useMemo(() => {
    const map = new Map<string, TransactionRecord>();

    buyerTransactionsById.forEach((transaction) => {
      map.set(transaction.id, transaction);
    });

    buyerTransactionsByDisplayName.forEach((transaction) => {
      map.set(transaction.id, transaction);
    });

    const fallbackPurchaseTransactions: TransactionRecord[] = myPurchases
      .filter(
        (purchase) =>
          !Array.from(map.values()).some((transaction) => transaction.relatedOrderId === purchase.id),
      )
      .map((purchase) => ({
        id: `txn-legacy-purchase-${purchase.id}`,
        createdAt: purchase.createdAt,
        userId: purchase.buyerId,
        userDisplayName: purchase.buyerDisplayName,
        type: 'PURCHASE',
        direction: 'DEBIT',
        amount: purchase.total,
        status: 'COMPLETED',
        note: `Покупка ${purchase.items.length} лицензий. Запись собрана из истории checkout.`,
        relatedOrderId: purchase.id,
      }));

    fallbackPurchaseTransactions.forEach((transaction) => {
      map.set(transaction.id, transaction);
    });

    return Array.from(map.values()).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [buyerTransactionsByDisplayName, buyerTransactionsById, myPurchases]);

  const producerIdentity =
    requestedIdentity ||
    (profileMode === 'producer'
      ? sessionProfile?.displayName ?? sessionUser?.displayName ?? ''
      : '');

  const requestedProfile = useAppSelector(selectUserProfileByIdentity(requestedIdentity));
  const producerProfileCandidate = useAppSelector(selectUserProfileByIdentity(producerIdentity));

  const producerTracks = useMemo(() => {
    return filterTracksByIdentity(allTracks, producerIdentity, producerProfileCandidate);
  }, [allTracks, producerIdentity, producerProfileCandidate]);

  const publicTracks = useMemo(() => {
    return filterTracksByIdentity(allTracks, requestedIdentity, requestedProfile).slice(0, 12);
  }, [allTracks, requestedIdentity, requestedProfile]);

  const publicProfile = useMemo(() => {
    return ensureFallbackProfile(
      requestedIdentity,
      requestedProfile,
      publicTracks.length > 0 ? 'PRODUCER' : 'BUYER',
    );
  }, [publicTracks.length, requestedIdentity, requestedProfile]);

  const producerProfile = useMemo(() => {
    return ensureFallbackProfile(producerIdentity, producerProfileCandidate, 'PRODUCER');
  }, [producerIdentity, producerProfileCandidate]);

  useEffect(() => {
    if (
      profileMode === 'public' &&
      publicProfile &&
      requestedIdentity.trim() &&
      !requestedProfile
    ) {
      dispatch(upsertUserProfile(publicProfile));
    }
  }, [dispatch, profileMode, publicProfile, requestedIdentity, requestedProfile]);

  useEffect(() => {
    if (
      profileMode === 'producer' &&
      producerProfile &&
      producerIdentity.trim() &&
      !producerProfileCandidate
    ) {
      dispatch(upsertUserProfile(producerProfile));
    }
  }, [
    dispatch,
    producerIdentity,
    producerProfile,
    producerProfileCandidate,
    profileMode,
  ]);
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

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [producerTracks]);

  const producerAlbums = useMemo(() => {
    const albums = producerTracks
      .map((track) => track.album)
      .filter((album): album is string => Boolean(album));

    return [...new Set(albums)];
  }, [producerTracks]);

  const isCatalogLoading = tracksQuery.isLoading;
  const isCatalogError = tracksQuery.isError;

  const resolveFollowKey = (profile: UserProfile | null, tracks: TrackSummary[]) => {
    return tracks[0]?.producerDisplayName ?? profile?.displayName ?? '';
  };

  const producerFollowKey = resolveFollowKey(producerProfile, producerTracks);
  const publicFollowKey = resolveFollowKey(publicProfile, publicTracks);

  const isFollowingProducer = producerFollowKey
    ? followedProducerKeySet.has(normalizeProducerFollowKey(producerFollowKey))
    : false;

  const isFollowingPublic = publicFollowKey
    ? followedProducerKeySet.has(normalizeProducerFollowKey(publicFollowKey))
    : false;

  const handleToggleFollow = (producerName: string, producerUserId?: string | null) => {
    const normalizedName = producerName.trim();

    if (!normalizedName) {
      return;
    }

    const isAlreadyFollowed = followedProducerKeySet.has(normalizeProducerFollowKey(normalizedName));

    dispatch(
      toggleProducerFollow({
        producerName: normalizedName,
        profileUserId: producerUserId ?? null,
        source: 'PROFILE_PAGE',
      }),
    );

    dispatch(
      pushNotification({
        type: 'FOLLOW',
        title: isAlreadyFollowed ? 'Подписка отменена' : 'Новая подписка',
        description: normalizedName,
        actionPath: `/profile/producer/${encodeURIComponent(normalizedName)}`,
        actionLabel: 'Открыть профиль',
        markAsRead: true,
      }),
    );
  };

  const handleTopUp = async (amount: number) => {
    if (!sessionUser || amount <= 0) {
      return;
    }

    try {
      const transaction = await topUp({
        userId: sessionUser.id,
        amount,
        note: 'Пополнение через mock payment gateway.',
      }).unwrap();

      dispatch(changeTokenBalanceBy(amount));
      dispatch(
        addTransactions([
          {
            id: transaction.id,
            createdAt: transaction.createdAt,
            userId: transaction.userId,
            userDisplayName: sessionUser.displayName,
            type: 'TOP_UP',
            direction: transaction.direction,
            amount: Number(transaction.amount),
            status: 'COMPLETED',
            note: transaction.note,
          },
        ]),
      );

      setTopUpStatus(`Баланс пополнен на ${amount} ток.`);
    } catch {
      setTopUpStatus('Не удалось пополнить баланс на сервере. Повторите попытку.');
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
      setProfileSaveSuccess('Профиль сохранен. Изменения уже применены в связанных блоках интерфейса.');
    } catch {
      setProfileSaveError('Не удалось сохранить профиль. Повторите попытку.');
    }
  };

  const handleRequestVerification = async (userId: string) => {
    try {
      await requestVerification({ userId }).unwrap();
    } catch {
      // errors are surfaced by mutation status in sections
    }
  };

  const handleReviewVerification = async (payload: ReviewVerificationRequest) => {
    try {
      await reviewVerification(payload).unwrap();
    } catch {
      // errors are surfaced by mutation status in sections
    }
  };

  const publicTabTarget = buildProfileRoute('public', publicProfile?.displayName || requestedIdentity || undefined);
  const producerTabTarget = buildProfileRoute(
    'producer',
    producerProfile?.displayName || producerIdentity || sessionProfile?.displayName || undefined,
  );

  const shouldShowFooterBoundary = profileMode !== 'cabinet';

  return (
    <main className='page profile-page'>
      <header className='page__header'>
        <h1 className='page__title'>{profileModeTitle[profileMode]}</h1>
        <p className='page__subtitle'>
          Единый профильный домен: кабинет пользователя, публичный профиль и витрина продюсера.
        </p>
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
        <PublicProfileSection
          profile={publicProfile}
          hasIdentity={Boolean(requestedIdentity)}
          tracks={publicTracks}
          isCatalogLoading={isCatalogLoading}
          isCatalogError={isCatalogError}
          isFollowing={isFollowingPublic}
          onToggleFollow={() => {
            if (publicFollowKey) {
              handleToggleFollow(publicFollowKey, publicProfile?.userId);
            }
          }}
        />
      ) : null}

      {profileMode === 'producer' ? (
        producerProfile ? (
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
            onToggleFollow={() => {
              if (producerFollowKey) {
                handleToggleFollow(producerFollowKey, producerProfile?.userId);
              }
            }}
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
            description='Укажите identity в URL или откройте свой профиль из кабинета.'
          />
        )
      ) : null}

      {shouldShowFooterBoundary ? (
        <p className='page__subtitle profile-footer-note'>
          <FiMusic aria-hidden='true' />
          <span>
            Verification и profile update работают через честную local API boundary до подключения backend endpoints.
          </span>
        </p>
      ) : null}
    </main>
  );
};








