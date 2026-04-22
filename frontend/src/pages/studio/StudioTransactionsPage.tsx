import { useMemo } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import {
  selectLicensesByProducer,
  selectPayoutRequestsByProducer,
  selectProducerTransactions,
} from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';

type TimelineEntry = {
  id: string;
  createdAt: string;
  title: string;
  description: string;
  amountLabel: string;
};

export const StudioTransactionsPage = () => {
  const user = useAppSelector(selectSessionUser);
  const producerDisplayName = user?.displayName ?? '';
  const producerLicenses = useAppSelector(selectLicensesByProducer(producerDisplayName));
  const producerTransactions = useAppSelector(selectProducerTransactions(producerDisplayName));
  const payoutRequests = useAppSelector(selectPayoutRequestsByProducer(user?.id ?? ''));

  const timeline = useMemo<TimelineEntry[]>(() => {
    return producerTransactions
      .filter((transaction) => transaction.type === 'SALE' || transaction.type === 'PAYOUT_REQUEST')
      .map((transaction) => ({
        id: transaction.id,
        createdAt: transaction.createdAt,
        title: transaction.type === 'SALE' ? 'License sale' : 'Payout request',
        description: transaction.note,
        amountLabel: `${transaction.direction === 'DEBIT' ? '-' : '+'}${transaction.amount} tokens`,
      }))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [producerTransactions]);

  const latestLicenses = useMemo(
    () =>
      [...producerLicenses]
        .sort((a, b) => +new Date(b.issuedAt) - +new Date(a.issuedAt))
        .slice(0, 24),
    [producerLicenses],
  );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Producer transactions</h1>
        <p className='page__subtitle'>Financial timeline plus issued licenses. Revenue is based on transaction records.</p>
      </header>

      {timeline.length === 0 ? (
        <EmptyState title='No operations yet' description='Records will appear after first sales and payout requests.' />
      ) : null}

      {timeline.length > 0 ? (
        <section className='panel grid'>
          <h2 className='page-section__title'>Financial timeline</h2>
          {timeline.map((entry) => (
            <article key={entry.id} className='row row--between'>
              <div>
                <strong>{entry.title}</strong>
                <div className='page__subtitle'>{entry.description}</div>
                <small className='page__subtitle'>
                  {new Date(entry.createdAt).toLocaleString('ru-RU')}
                </small>
              </div>
              <strong>{entry.amountLabel}</strong>
            </article>
          ))}
        </section>
      ) : null}

      <section className='panel grid'>
        <h2 className='page-section__title'>Issued licenses</h2>
        {latestLicenses.length === 0 ? (
          <p className='page__subtitle'>No licenses yet.</p>
        ) : (
          latestLicenses.map((license) => (
            <article key={license.id} className='row row--between'>
              <div>
                <strong>{license.trackTitle}</strong>
                <div className='page__subtitle'>
                  {license.license} • buyer: {license.buyerDisplayName}
                </div>
                <small className='page__subtitle'>{new Date(license.issuedAt).toLocaleString('ru-RU')}</small>
              </div>
              <strong>{license.price} tokens</strong>
            </article>
          ))
        )}
      </section>

      {payoutRequests.length > 0 ? (
        <section className='panel grid'>
          <h2 className='page-section__title'>Payout requests</h2>
          {payoutRequests.map((request) => (
            <article key={request.id} className='row row--between'>
              <div>
                <strong>{request.amount} tokens</strong>
                <div className='page__subtitle'>Status: {request.status}</div>
              </div>
              <small className='page__subtitle'>{new Date(request.createdAt).toLocaleString('ru-RU')}</small>
            </article>
          ))}
        </section>
      ) : null}
    </main>
  );
};
