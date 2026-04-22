import { useMemo } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import { useGetPayoutsQuery } from '@/entities/payout/api/payouts.api';
import { useGetTransactionsQuery } from '@/entities/transaction/api/transactions.api';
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
  const producerId = user?.id ?? '';

  const { data: producerTransactions = [] } = useGetTransactionsQuery(producerId, { skip: !producerId });
  const { data: payoutRequests = [] } = useGetPayoutsQuery(producerId, { skip: !producerId });

  const timeline = useMemo<TimelineEntry[]>(() => {
    return producerTransactions
      .filter((transaction) => transaction.type === 'CHECKOUT_CREDIT' || transaction.type === 'PAYOUT_REQUEST')
      .map((transaction) => ({
        id: transaction.id,
        createdAt: transaction.createdAt,
        title: transaction.type === 'CHECKOUT_CREDIT' ? 'License sale' : 'Payout request',
        description: transaction.note,
        amountLabel: `${transaction.direction === 'DEBIT' ? '-' : '+'}${transaction.amount} tokens`,
      }))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [producerTransactions]);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Producer transactions</h1>
        <p className='page__subtitle'>Financial timeline is loaded from server-side ledger transactions.</p>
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
