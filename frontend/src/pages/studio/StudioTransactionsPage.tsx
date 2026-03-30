import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';

export const StudioTransactionsPage = () => {
  const user = useAppSelector(selectSessionUser);
  const purchases = useAppSelector(selectPurchases);

  const producerSales = purchases
    .flatMap((purchase) =>
      purchase.items
        .filter((item) => item.producerDisplayName === user?.displayName)
        .map((item) => ({ ...item, createdAt: purchase.createdAt, orderId: purchase.id })),
    );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Транзакции продюсера</h1>
        <p className='page__subtitle'>История продаж и лицензий по вашим трекам.</p>
      </header>

      {producerSales.length === 0 ? (
        <EmptyState title='Продаж пока нет' description='После первых покупок данные появятся в этом разделе.' />
      ) : null}

      {producerSales.length > 0 ? (
        <section className='panel grid'>
          {producerSales.map((sale) => (
            <article key={`${sale.orderId}-${sale.trackId}-${sale.license}`} className='row row--between'>
              <div>
                <strong>{sale.title}</strong>
                <div className='page__subtitle'>{sale.license} • {new Date(sale.createdAt).toLocaleString('ru-RU')}</div>
              </div>
              <strong>{sale.price} ток.</strong>
            </article>
          ))}
        </section>
      ) : null}
    </main>
  );
};
