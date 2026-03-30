import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPurchaseCount, selectPurchases } from '@/entities/order/model/order.selectors';

export const AdminOverviewPage = () => {
  const purchases = useAppSelector(selectPurchases);
  const purchaseCount = useAppSelector(selectPurchaseCount);
  const turnover = purchases.reduce((acc, purchase) => acc + purchase.total, 0);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title page__title--dense'>Админ-панель</h1>
        <p className='page__subtitle'>Ключевые показатели платформы и операций.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong>{purchaseCount}</strong>
          <span>Количество покупок</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{turnover} ток.</strong>
          <span>Оборот платформы</span>
        </article>
      </section>
    </main>
  );
};


