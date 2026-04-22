import { IoCheckmarkCircle as FiCheckCircle, IoLink as FiLink } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import type { TrackSummary } from '@/entities/track/model/track.types';
import type { UserProfile } from '@/entities/user/model/userProfile.types';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';
import { ProfileVerificationBadge } from '@/entities/user/ui/ProfileVerificationBadge';
import { ReportIssueButton } from '@/features/report/create-report/ui/ReportIssueButton';

interface PublicProfileSectionProps {
  profile: UserProfile | null;
  hasIdentity: boolean;
  tracks: TrackSummary[];
  isCatalogLoading: boolean;
  isCatalogError: boolean;
  isFollowing: boolean;
  onToggleFollow: () => void;
}

const getPublicMetaLinks = (profile: UserProfile) => {
  return [profile.socials.website, profile.socials.instagram, profile.socials.youtube].filter(Boolean);
};

export const PublicProfileSection = ({
  profile,
  hasIdentity,
  tracks,
  isCatalogLoading,
  isCatalogError,
  isFollowing,
  onToggleFollow,
}: PublicProfileSectionProps) => {
  if (!hasIdentity || !profile) {
    return (
      <section className='panel profile-block'>
        <p className='page__subtitle'>
          Укажите идентификатор профиля в URL: <code>/profile/public/:profileId</code>. Для локальной проверки доступен пример профиля.
        </p>
        <Link className='button button--ghost' to='/profile/public/gzdeww'>
          <span className='button__content'>
            <span className='button__label'>Открыть пример профиля</span>
          </span>
        </Link>
      </section>
    );
  }

  const publicLinks = getPublicMetaLinks(profile);
  const canFollow = profile.role === 'PRODUCER' && !profile.isBlocked;

  return (
    <>
      <section className='panel profile-hero profile-hero--public'>
        <div className='profile-hero__identity'>
          <UserAvatar
            size='lg'
            displayName={profile.displayName}
            avatarUrl={profile.avatarUrl}
          />

          <div className='profile-hero__meta'>
            <small>Публичный профиль</small>
            <h2 className='page-section__title'>{profile.displayName}</h2>
            <p className='page__subtitle'>
              {profile.bio || 'Открытые данные профиля: только публичная информация без приватного кабинета.'}
            </p>
            <ProfileVerificationBadge status={profile.verificationStatus} />
            {profile.isBlocked ? <span className='badge badge--danger'>Аккаунт ограничен</span> : null}
          </div>
        </div>

        <div className='profile-hero__actions'>
          {canFollow ? (
            <button type='button' className='button button--secondary' onClick={onToggleFollow}>
              <span className='button__content'>
                <span className='button__icon'>
                  <FiCheckCircle aria-hidden='true' />
                </span>
                <span className='button__label'>{isFollowing ? 'Вы подписаны' : 'Подписаться'}</span>
              </span>
            </button>
          ) : null}

          <ReportIssueButton
            targetType='PROFILE'
            targetId={profile.userId}
            targetLabel={`Профиль ${profile.displayName}`}
            buttonLabel='Репорт профиля'
          />

          {profile.role === 'PRODUCER' ? (
            <Link className='button button--ghost' to={getProducerProfilePath(profile.displayName)}>
              <span className='button__content'>
                <span className='button__label'>Режим продюсера</span>
              </span>
            </Link>
          ) : null}
        </div>
      </section>

      {publicLinks.length > 0 ? (
        <section className='panel profile-block'>
          <div className='profile-block__head'>
            <h3 className='page-section__title'>Публичные ссылки</h3>
          </div>
          <ul className='profile-link-list'>
            {publicLinks.map((link) => (
              <li key={link}>
                <a href={link} target='_blank' rel='noreferrer noopener'>
                  <FiLink aria-hidden='true' />
                  <span>{link}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className='panel profile-block'>
        <div className='profile-block__head'>
          <h3 className='page-section__title'>Публичные релизы</h3>
        </div>

        {isCatalogLoading ? <LoadingState message='Загружаем публичные релизы...' /> : null}
        {isCatalogError ? <ErrorState message='Не удалось загрузить публичные релизы.' /> : null}
        {!isCatalogLoading && !isCatalogError && tracks.length === 0 ? (
          <EmptyState title='Публичные релизы не найдены' description='Пока нет опубликованных треков для этого профиля.' />
        ) : null}
        {tracks.length > 0 ? <TrackList tracks={tracks} viewMode='cards' /> : null}
      </section>
    </>
  );
};
