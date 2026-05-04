import { IoArrowForward as FiArrowUpRight, IoStar as FiStar } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import {
  useCreateSubscriptionMutation,
  useDeleteSubscriptionMutation,
  useGetSubscriptionsQuery,
} from '@/entities/subscription/api/subscriptions.api';
import { useGetPublicUserProfileQuery } from '@/entities/user/api/users.api';
import { ProfileVerificationBadge } from '@/entities/user/ui/ProfileVerificationBadge';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';

interface ProducerCompactCardProps {
  producerDisplayName: string;
  producerId?: string;
}

export const ProducerCompactCard = ({
  producerDisplayName,
  producerId,
}: ProducerCompactCardProps) => {
  const sessionUser = useAppSelector(selectSessionUser);
  const profileIdentity = producerId || producerDisplayName;
  const profileQuery = useGetPublicUserProfileQuery(profileIdentity, { skip: !profileIdentity });
  const { data: subscriptions = [] } = useGetSubscriptionsQuery(
    { targetBuyerId: sessionUser?.id ?? '' },
    { skip: !sessionUser },
  );
  const [createSubscription, createSubscriptionState] = useCreateSubscriptionMutation();
  const [deleteSubscription, deleteSubscriptionState] = useDeleteSubscriptionMutation();

  const profile = profileQuery.data ?? null;
  const displayName = profile?.displayName ?? producerDisplayName;
  const resolvedProducerId = profile?.userId ?? producerId ?? null;
  const isFollowing = resolvedProducerId
    ? subscriptions.some((subscription) => subscription.profileUserId === resolvedProducerId)
    : false;
  const isBusy = createSubscriptionState.isLoading || deleteSubscriptionState.isLoading;

  return (
    <section className='panel producer-compact'>
      <div className='producer-compact__head'>
        <UserAvatar
          size='md'
          className='producer-compact__avatar'
          displayName={displayName}
          avatarUrl={profile?.avatarUrl ?? null}
        />

        <div className='producer-compact__identity'>
          <small>Профиль продюсера</small>
          <strong>{displayName}</strong>
          {profile?.bio ? <p className='page__subtitle'>{profile.bio}</p> : null}
          {profile ? <ProfileVerificationBadge status={profile.verificationStatus} /> : null}
        </div>
      </div>

      <div className='producer-compact__actions row'>
        <button
          type='button'
          className='button button--secondary'
          disabled={!sessionUser || !resolvedProducerId || isBusy || sessionUser.id === resolvedProducerId}
          onClick={() => {
            if (!resolvedProducerId) {
              return;
            }
            if (isFollowing) {
              void deleteSubscription({ producerId: resolvedProducerId });
              return;
            }
            void createSubscription({ producerId: resolvedProducerId });
          }}
        >
          <span className='button__content'>
            <span className='button__icon'>
              <FiStar aria-hidden='true' />
            </span>
            <span className='button__label'>{isFollowing ? 'Вы подписаны' : 'Подписаться'}</span>
          </span>
        </button>

        <Link
          className='button button--ghost'
          to={getProducerProfilePath(displayName)}
        >
          <span className='button__content'>
            <span className='button__label'>Профиль автора</span>
            <span className='button__icon'>
              <FiArrowUpRight aria-hidden='true' />
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
};
