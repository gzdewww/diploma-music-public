import { useMemo, useState } from 'react';
import { IoLink as FiLink, IoStar as FiStar } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import type { TrackSummary } from '@/entities/track/model/track.types';
import type {
  ReviewVerificationRequest,
  UserProfile,
} from '@/entities/user/model/userProfile.types';
import { getAlbumPath } from '@/shared/lib/marketplaceLinks';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';
import { ProfileVerificationBadge } from '@/entities/user/ui/ProfileVerificationBadge';
import { ReportIssueButton } from '@/features/report/create-report/ui/ReportIssueButton';

interface ProducerProfileSectionProps {
  profile: UserProfile;
  producerTracks: TrackSummary[];
  producerFeaturedTracks: TrackSummary[];
  producerGenres: Array<[string, number]>;
  producerAlbums: string[];
  producerTotalLikes: number;
  producerAverageBpm: number;
  isOwner: boolean;
  canModerateVerification: boolean;
  isFollowing: boolean;
  isVerificationBusy: boolean;
  isCatalogLoading: boolean;
  isCatalogError: boolean;
  onToggleFollow: () => void;
  onRequestVerification: () => void;
  onReviewVerification: (payload: ReviewVerificationRequest) => void;
}

const resolveSocialLinks = (profile: UserProfile) => {
  return [
    profile.socials.website,
    profile.socials.instagram,
    profile.socials.youtube,
    profile.socials.soundcloud,
    profile.socials.telegram,
  ].filter(Boolean);
};

export const ProducerProfileSection = ({
  profile,
  producerTracks,
  producerFeaturedTracks,
  producerGenres,
  producerAlbums,
  producerTotalLikes,
  producerAverageBpm,
  isOwner,
  canModerateVerification,
  isFollowing,
  isVerificationBusy,
  isCatalogLoading,
  isCatalogError,
  onToggleFollow,
  onRequestVerification,
  onReviewVerification,
}: ProducerProfileSectionProps) => {
  const [moderationNote, setModerationNote] = useState('');

  const socialLinks = useMemo(() => resolveSocialLinks(profile), [profile]);
  const canRequestVerification =
    isOwner &&
    (profile.verificationStatus === 'UNVERIFIED' || profile.verificationStatus === 'REJECTED');
  const showModerationActions =
    canModerateVerification &&
    !isOwner &&
    (profile.verificationStatus === 'PENDING' || profile.verificationStatus === 'UNVERIFIED' || profile.verificationStatus === 'REJECTED');

  return (
    <>
      <section className='panel profile-hero profile-hero--producer'>
        <div className='profile-hero__identity'>
          <UserAvatar
            size='lg'
            displayName={profile.displayName}
            avatarUrl={profile.avatarUrl}
          />

          <div className='profile-hero__meta'>
            <small>Профиль продюсера</small>
            <h2 className='page-section__title'>{profile.displayName}</h2>
            <p className='page__subtitle'>
              {profile.bio || 'Профиль автора. Био и социальные ссылки можно обновить в личном кабинете.'}
            </p>
            <ProfileVerificationBadge status={profile.verificationStatus} />
            {profile.isBlocked ? <span className='badge badge--danger'>Аккаунт ограничен модерацией</span> : null}
            <div className='track-card__meta'>
              {producerGenres.map(([genre]) => (
                <span key={genre} className='track-meta-pill'>
                  {genre}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className='profile-hero__actions'>
          {!isOwner && !profile.isBlocked ? (
            <button type='button' className='button button--primary' onClick={onToggleFollow}>
              <span className='button__content'>
                <span className='button__icon'>
                  <FiStar aria-hidden='true' />
                </span>
                <span className='button__label'>{isFollowing ? 'Вы подписаны' : 'Подписаться'}</span>
              </span>
            </button>
          ) : null}

          {!isOwner ? (
            <ReportIssueButton
              targetType='PROFILE'
              targetId={profile.userId}
              targetLabel={`Продюсер ${profile.displayName}`}
              buttonLabel='Репорт профиля'
            />
          ) : null}

          {canRequestVerification ? (
            <button
              type='button'
              className='button button--secondary'
              disabled={isVerificationBusy}
              onClick={onRequestVerification}
            >
              <span className='button__content'>
                <span className='button__label'>
                  {isVerificationBusy ? 'Отправка...' : 'Запросить верификацию'}
                </span>
              </span>
            </button>
          ) : null}
        </div>
      </section>

      <section className='profile-summary-strip'>
        <article className='panel profile-summary-card'>
          <small>Треки</small>
          <strong>{producerTracks.length}</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Лайки</small>
          <strong>{producerTotalLikes}</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Альбомы</small>
          <strong>{producerAlbums.length}</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Средний BPM</small>
          <strong>{producerAverageBpm || '-'}</strong>
        </article>
      </section>

      <section className='profile-layout'>
        <div className='profile-layout__main'>
          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Главные релизы</h3>
            </div>

            {isCatalogLoading ? <LoadingState message='Загружаем релизы продюсера...' /> : null}
            {isCatalogError ? <ErrorState message='Не удалось загрузить релизы продюсера.' /> : null}
            {!isCatalogLoading && !isCatalogError && producerTracks.length === 0 ? (
              <EmptyState
                title='Треки продюсера не найдены'
                description='Проверьте идентификатор профиля или загрузите треки через studio upload.'
              />
            ) : null}
            {producerFeaturedTracks.length > 0 ? (
              <TrackList tracks={producerFeaturedTracks} viewMode='cards' />
            ) : null}
          </section>

          {producerTracks.length > 0 ? (
            <section className='panel profile-block'>
              <div className='profile-block__head'>
                <h3 className='page-section__title'>Вся дискография</h3>
              </div>
              <TrackList tracks={producerTracks} viewMode='table' />
            </section>
          ) : null}
        </div>

        <aside className='profile-layout__side'>
          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>О продюсере</h3>
            </div>
            <p className='page__subtitle'>
              {profile.bio || 'Био пока не заполнено. Продюсер может обновить информацию в разделе настроек профиля.'}
            </p>

            {socialLinks.length > 0 ? (
              <ul className='profile-link-list'>
                {socialLinks.map((link) => (
                  <li key={link}>
                    <a href={link} target='_blank' rel='noreferrer noopener'>
                      <FiLink aria-hidden='true' />
                      <span>{link}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='page__subtitle'>Публичные ссылки пока не добавлены.</p>
            )}
          </section>

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Контекст релизов</h3>
            </div>
            <ul className='profile-account-list'>
              <li>
                <span>Сильный жанр</span>
                <strong>{producerGenres[0]?.[0] ?? '-'}</strong>
              </li>
              <li>
                <span>Релизы в альбомах</span>
                <strong>{producerAlbums.length}</strong>
              </li>
              <li>
                <span>Верификация</span>
                <strong>
                  <ProfileVerificationBadge status={profile.verificationStatus} />
                </strong>
              </li>
            </ul>
            {producerAlbums.length > 0 ? (
              <div className='track-card__meta'>
                {producerAlbums.slice(0, 4).map((album) => (
                  <Link key={album} className='track-meta-pill' to={getAlbumPath(album)}>
                    {album}
                  </Link>
                ))}
              </div>
            ) : null}
          </section>

          {showModerationActions ? (
            <section className='panel profile-block'>
              <div className='profile-block__head'>
                <h3 className='page-section__title'>Модерация верификации</h3>
                <p className='page__subtitle'>Mock boundary: действия фиксируются локально до подключения moderation API.</p>
              </div>

              <label className='field'>
                <span className='field__label'>Комментарий модерации</span>
                <textarea
                  className='textarea'
                  placeholder='Причина решения (опционально)'
                  value={moderationNote}
                  onChange={(event) => setModerationNote(event.target.value)}
                />
              </label>

              <div className='row'>
                <button
                  type='button'
                  className='button button--secondary'
                  disabled={isVerificationBusy}
                  onClick={() =>
                    onReviewVerification({
                      userId: profile.userId,
                      status: 'VERIFIED',
                      note: moderationNote,
                    })
                  }
                >
                  <span className='button__content'>
                    <span className='button__label'>Подтвердить</span>
                  </span>
                </button>

                <button
                  type='button'
                  className='button button--danger'
                  disabled={isVerificationBusy}
                  onClick={() =>
                    onReviewVerification({
                      userId: profile.userId,
                      status: 'REJECTED',
                      note: moderationNote,
                    })
                  }
                >
                  <span className='button__content'>
                    <span className='button__label'>Отклонить</span>
                  </span>
                </button>
              </div>
            </section>
          ) : null}
        </aside>
      </section>
    </>
  );
};
