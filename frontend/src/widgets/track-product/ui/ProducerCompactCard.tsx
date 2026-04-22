import { IoArrowForward as FiArrowUpRight, IoStar as FiStar } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import {
  selectIsFollowingProducer,
} from '@/entities/subscription/model/subscription.selectors';
import { toggleProducerFollow } from '@/entities/subscription/model/subscription.slice';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { selectUserProfileByIdentity } from '@/entities/user/model/userProfile.selectors';
import { buildFallbackProfile } from '@/entities/user/model/userProfile.utils';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import { ProfileVerificationBadge } from '@/entities/user/ui/ProfileVerificationBadge';

interface ProducerCompactCardProps {
  producerDisplayName: string;
}

export const ProducerCompactCard = ({
  producerDisplayName,
}: ProducerCompactCardProps) => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const profileFromStore = useAppSelector(selectUserProfileByIdentity(producerDisplayName));
  const profile = profileFromStore ?? buildFallbackProfile(producerDisplayName, 'PRODUCER');
  const isFollowing = useAppSelector(selectIsFollowingProducer(profile.displayName));

  return (
    <section className='panel producer-compact'>
      <div className='producer-compact__head'>
        <UserAvatar
          size='md'
          className='producer-compact__avatar'
          displayName={profile.displayName}
          avatarUrl={profile.avatarUrl}
        />

        <div className='producer-compact__identity'>
          <small>Профиль продюсера</small>
          <strong>{profile.displayName}</strong>
          <p className='page__subtitle'>
            {profile.bio || 'Автор трека и ключевой творческий контекст этой страницы.'}
          </p>
          <ProfileVerificationBadge status={profile.verificationStatus} />
        </div>
      </div>

      <div className='producer-compact__actions row'>
        <button
          type='button'
          className='button button--secondary'
          disabled={!sessionUser}
          onClick={() => {
            const wasFollowing = isFollowing;

            dispatch(
              toggleProducerFollow({
                producerName: profile.displayName,
                profileUserId: profile.userId,
                source: 'TRACK_PAGE',
              }),
            );

            dispatch(
              pushNotification({
                type: 'FOLLOW',
                title: wasFollowing ? 'Подписка отменена' : 'Подписка оформлена',
                description: `${profile.displayName}`,
                actionPath: getProducerProfilePath(profile.displayName),
                actionLabel: 'Открыть профиль',
                markAsRead: true,
              }),
            );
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
          to={getProducerProfilePath(profile.displayName)}
        >
          <span className='button__content'>
            <span className='button__label'>Открыть профиль автора</span>
            <span className='button__icon'>
              <FiArrowUpRight aria-hidden='true' />
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
};
