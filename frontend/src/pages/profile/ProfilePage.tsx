import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectFavoriteTrackIds } from '@/entities/engagement/model/engagement.selectors';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';

export const ProfilePage = () => {
  const sessionUser = useAppSelector(selectSessionUser);
  const favoriteTrackIds = useAppSelector(selectFavoriteTrackIds);
  const purchases = useAppSelector(selectPurchases);

  const myPurchases = purchases.filter((purchase) => purchase.buyerId === sessionUser?.id);
  const totalSpent = myPurchases.reduce((acc, purchase) => acc + purchase.total, 0);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Профиль покупателя</h1>
        <p className='page__subtitle'>История покупок, избранное и управление аккаунтом.</p>
      </header>

      {!sessionUser ? <EmptyState title='Сессия не найдена' /> : null}

      {sessionUser ? (
        <section className='studio-stats'>
          <article className='panel studio-stat-card'>
            <strong>{sessionUser.displayName}</strong>
            <span>{sessionUser.email}</span>
          </article>
          <article className='panel studio-stat-card'>
            <strong>{favoriteTrackIds.length}</strong>
            <span>Треков в избранном</span>
          </article>
          <article className='panel studio-stat-card'>
            <strong>{myPurchases.length}</strong>
            <span>Покупок</span>
          </article>
          <article className='panel studio-stat-card'>
            <strong>{totalSpent} ток.</strong>
            <span>Потрачено</span>
          </article>
        </section>
      ) : null}

      {myPurchases.length > 0 ? (
        <section className='panel grid'>
          <h2 className='page-section__title'>История операций</h2>
          {myPurchases.map((purchase) => (
            <article key={purchase.id} className='profile-transaction'>
              <div className='row row--between'>
                <strong>Заказ #{purchase.id}</strong>
                <strong>{purchase.total} ток.</strong>
              </div>
              <div className='page__subtitle'>{new Date(purchase.createdAt).toLocaleString('ru-RU')}</div>
              <div className='track-card__meta'>
                {purchase.items.map((item) => (
                  <span key={`${purchase.id}-${item.trackId}-${item.license}`} className='track-meta-pill'>
                    {item.title} ({item.license})
                  </span>
                ))}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState title='Покупок пока нет' description='После checkout покупки будут отображаться в кабинете.' />
      )}

      <div className='row section-row-spacer'>
        <Link className='button button--ghost' to='/catalog'>
          <span className='button__content'><span className='button__label'>Вернуться в каталог</span></span>
        </Link>
      </div>
    </main>
  );
};


