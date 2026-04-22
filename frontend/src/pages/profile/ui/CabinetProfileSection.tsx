import { IoArrowForward as FiArrowRight, IoCard as FiCreditCard } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import type { LicenseRecord, PurchaseOrder, TransactionRecord } from '@/entities/order/model/order.types';
import type { SessionUser } from '@/entities/session/model/session.types';
import type { TrackSummary } from '@/entities/track/model/track.types';
import type { UserProfile, UserProfilePatch } from '@/entities/user/model/userProfile.types';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';
import { Button } from '@/shared/ui/button/Button';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { PurchasedContentAccess } from '@/widgets/order-access/ui/PurchasedContentAccess';
import { TrackList } from '@/widgets/track-list/ui/TrackList';
import { ProfileSettingsForm } from '@/pages/profile/ui/ProfileSettingsForm';
import { ProfileVerificationBadge } from '@/entities/user/ui/ProfileVerificationBadge';
import { ReportIssueButton } from '@/features/report/create-report/ui/ReportIssueButton';

const TOP_UP_PRESETS = [100, 250, 500, 1000] as const;

const transactionTypeLabels: Record<TransactionRecord['type'], string> = {
  TOP_UP: 'Пополнение баланса',
  ADMIN_GRANT: 'Начисление администратором',
  PURCHASE: 'Покупка лицензий',
  SALE: 'Продажа',
  PAYOUT_REQUEST: 'Запрос выплаты',
};

interface CabinetProfileSectionProps {
  sessionUser: SessionUser;
  profile: UserProfile;
  favoriteTrackIds: string[];
  myPurchases: PurchaseOrder[];
  buyerLicenses: LicenseRecord[];
  buyerTransactions: TransactionRecord[];
  favoriteTracks: TrackSummary[];
  purchasedTrackCount: number;
  topUpStatus: string | null;
  isCatalogLoading: boolean;
  isCatalogError: boolean;
  isProfileSaving: boolean;
  isRequestingVerification: boolean;
  profileSaveError: string | null;
  profileSaveSuccess: string | null;
  onTopUp: (amount: number) => void;
  onSaveProfile: (patch: UserProfilePatch) => Promise<void>;
  onRequestVerification: () => Promise<void>;
}

export const CabinetProfileSection = ({
  sessionUser,
  profile,
  favoriteTrackIds,
  myPurchases,
  buyerLicenses,
  buyerTransactions,
  favoriteTracks,
  purchasedTrackCount,
  topUpStatus,
  isCatalogLoading,
  isCatalogError,
  isProfileSaving,
  isRequestingVerification,
  profileSaveError,
  profileSaveSuccess,
  onTopUp,
  onSaveProfile,
  onRequestVerification,
}: CabinetProfileSectionProps) => {
  const totalSpent = myPurchases.reduce((acc, purchase) => acc + purchase.total, 0);
  const canRequestVerification =
    sessionUser.role === 'PRODUCER' &&
    (profile.verificationStatus === 'UNVERIFIED' || profile.verificationStatus === 'REJECTED');

  return (
    <>
      <section className='panel profile-hero'>
        <div className='profile-hero__identity'>
          <UserAvatar
            size='lg'
            displayName={profile.displayName}
            avatarUrl={profile.avatarUrl}
          />

          <div className='profile-hero__meta'>
            <small>Личный кабинет</small>
            <h2 className='page-section__title'>{profile.displayName}</h2>
            <p className='page__subtitle'>
              {sessionUser.email} • {sessionUser.role}
            </p>
            <ProfileVerificationBadge status={profile.verificationStatus} />
            {profile.isBlocked ? <span className='badge badge--danger'>Аккаунт ограничен модерацией</span> : null}
          </div>
        </div>

        <div className='profile-hero__actions'>
          <span className='track-meta-pill'>Баланс: {sessionUser.tokenBalance} ток.</span>
          <Link className='button button--primary' to='/catalog'>
            <span className='button__content'>
              <span className='button__label'>Открыть каталог</span>
              <span className='button__icon'>
                <FiArrowRight aria-hidden='true' />
              </span>
            </span>
          </Link>
          <Link className='button button--ghost' to='/cart'>
            <span className='button__content'>
              <span className='button__label'>Перейти в корзину</span>
            </span>
          </Link>
        </div>
      </section>

      <section className='profile-summary-strip'>
        <article className='panel profile-summary-card'>
          <small>Избранное</small>
          <strong>{favoriteTrackIds.length}</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Покупки</small>
          <strong>{myPurchases.length}</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Потрачено</small>
          <strong>{totalSpent} ток.</strong>
        </article>
        <article className='panel profile-summary-card'>
          <small>Лицензии</small>
          <strong>{buyerLicenses.length}</strong>
        </article>
      </section>

      <section className='profile-layout'>
        <div className='profile-layout__main'>
          <section className='panel profile-block'>
            <ProfileSettingsForm
              profile={profile}
              isSaving={isProfileSaving}
              errorMessage={profileSaveError}
              successMessage={profileSaveSuccess}
              onSave={onSaveProfile}
            />
          </section>

          <section className='panel profile-block'>
            <PurchasedContentAccess
              licenses={buyerLicenses}
              title='Доступ к приобретенному контенту'
              subtitle='Материалы из покупок: открыть трек, скачать лицензию и получить пакет активов.'
              emptyMessage='Лицензий пока нет.'
              limit={12}
            />
          </section>

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Недавние покупки</h3>
              <p className='page__subtitle'>История checkout по текущему аккаунту.</p>
            </div>

            {myPurchases.length === 0 ? (
              <p className='page__subtitle'>Покупок пока нет.</p>
            ) : (
              <div className='profile-transaction-list'>
                {myPurchases.slice(0, 6).map((purchase) => (
                  <article key={purchase.id} className='profile-transaction'>
                    <div className='row row--between'>
                      <strong>Заказ #{purchase.id}</strong>
                      <strong>{purchase.total} ток.</strong>
                    </div>
                    <small className='page__subtitle'>
                      {new Date(purchase.createdAt).toLocaleString('ru-RU')}
                    </small>
                    <div className='track-card__meta'>
                      {purchase.items.map((item) => (
                        <span key={`${purchase.id}-${item.trackId}-${item.license}`} className='track-meta-pill'>
                          {item.title} ({item.license})
                        </span>
                      ))}
                    </div>
                    <ReportIssueButton
                      targetType='DEAL'
                      targetId={purchase.id}
                      targetLabel={`Заказ ${purchase.id}`}
                      buttonLabel='Сообщить о сделке'
                    />
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>История операций</h3>
              <p className='page__subtitle'>Пополнения, покупки и админ-начисления в единой ленте.</p>
            </div>

            {buyerTransactions.length === 0 ? (
              <p className='page__subtitle'>Операций пока нет.</p>
            ) : (
              <div className='profile-transaction-list'>
                {buyerTransactions.slice(0, 12).map((transaction) => (
                  <article key={transaction.id} className='profile-transaction'>
                    <div className='row row--between'>
                      <strong>{transactionTypeLabels[transaction.type]}</strong>
                      <strong>
                        {transaction.direction === 'DEBIT' ? '-' : '+'}
                        {transaction.amount} ток.
                      </strong>
                    </div>
                    <div className='page__subtitle'>{transaction.note}</div>
                    <small className='page__subtitle'>
                      {new Date(transaction.createdAt).toLocaleString('ru-RU')} • {transaction.status}
                    </small>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Избранные треки</h3>
              <p className='page__subtitle'>Сохраненные позиции из каталога.</p>
            </div>

            {isCatalogLoading ? <LoadingState message='Подгружаем избранные треки...' /> : null}
            {isCatalogError ? <ErrorState message='Не удалось загрузить треки для избранного.' /> : null}
            {!isCatalogLoading && !isCatalogError && favoriteTracks.length === 0 ? (
              <p className='page__subtitle'>Список избранного пока пуст.</p>
            ) : null}
            {favoriteTracks.length > 0 ? <TrackList tracks={favoriteTracks.slice(0, 8)} viewMode='list' /> : null}
          </section>
        </div>

        <aside className='profile-layout__side'>
          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Аккаунт</h3>
            </div>
            <ul className='profile-account-list'>
              <li>
                <span>Статус</span>
                <strong>
                  {profile.verificationStatus === 'VERIFIED' ? 'Подтвержден' : 'Базовый'}
                </strong>
              </li>
              <li>
                <span>Роль</span>
                <strong>{sessionUser.role}</strong>
              </li>
              <li>
                <span>ID</span>
                <strong>{sessionUser.id}</strong>
              </li>
              <li>
                <span>Уникальные треки</span>
                <strong>{purchasedTrackCount}</strong>
              </li>
            </ul>
          </section>

          {sessionUser.role === 'PRODUCER' ? (
            <section className='panel profile-block'>
              <div className='profile-block__head'>
                <h3 className='page-section__title'>Кабинет продюсера</h3>
                <p className='page__subtitle'>Студийные страницы и публичный профиль автора используют одну модель идентичности.</p>
              </div>

              <div className='grid'>
                <Link className='button button--ghost' to='/studio'>
                  <span className='button__content'>
                    <span className='button__label'>Открыть studio</span>
                  </span>
                </Link>
                <Link className='button button--ghost' to={getProducerProfilePath(profile.displayName)}>
                  <span className='button__content'>
                    <span className='button__label'>Публичный профиль</span>
                  </span>
                </Link>
              </div>

              {canRequestVerification ? (
                <Button
                  type='button'
                  variant='secondary'
                  disabled={isRequestingVerification}
                  onClick={() => {
                    void onRequestVerification();
                  }}
                >
                  {isRequestingVerification ? 'Отправка...' : 'Запросить верификацию'}
                </Button>
              ) : null}

              {profile.verificationStatus === 'PENDING' ? (
                <p className='page__subtitle'>Запрос верификации отправлен. Ожидайте решения модерации.</p>
              ) : null}
            </section>
          ) : null}

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Пополнение токенов</h3>
            </div>
            <p className='page__subtitle'>
              Mock-граница: эмуляция платежного шлюза с записью операции в историю транзакций.
            </p>

            <div className='grid'>
              {TOP_UP_PRESETS.map((amount) => (
                <Button
                  key={amount}
                  type='button'
                  variant='ghost'
                  startIcon={<FiCreditCard aria-hidden='true' />}
                  onClick={() => onTopUp(amount)}
                >
                  +{amount} ток.
                </Button>
              ))}
            </div>

            {topUpStatus ? <p className='page__subtitle'>{topUpStatus}</p> : null}
          </section>

          <section className='panel profile-block'>
            <div className='profile-block__head'>
              <h3 className='page-section__title'>Быстрые действия</h3>
            </div>
            <div className='grid'>
              <Link className='button button--ghost' to='/catalog'>
                <span className='button__content'>
                  <span className='button__label'>Каталог</span>
                </span>
              </Link>
              <Link className='button button--ghost' to='/checkout'>
                <span className='button__content'>
                  <span className='button__label'>Оформление</span>
                </span>
              </Link>
            </div>
          </section>
        </aside>
      </section>
    </>
  );
};
