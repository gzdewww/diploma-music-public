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

const payoutStatusLabels: Record<string, string> = {
  PENDING: 'Ожидает решения',
  APPROVED: 'Одобрена',
  REJECTED: 'Отклонена',
  PAID: 'Выплачена',
};

export const StudioTransactionsPage = () => {
  const user = useAppSelector(selectSessionUser);
  const producerId = user?.id ?? '';

  const { data: producerTransactions = [] } = useGetTransactionsQuery(producerId, { skip: !producerId });
  const { data: payoutRequests = [] } = useGetPayoutsQuery(producerId, { skip: !producerId });

  const timeline = useMemo<TimelineEntry[]>(() => {
    return producerTransactions
      .filter((transaction) => transaction.type === 'SALE' || transaction.type === 'PAYOUT_REQUEST')
      .map((transaction) => ({
        id: transaction.id,
        createdAt: transaction.createdAt,
        title: transaction.type === 'SALE' ? 'Продажа лицензии' : 'Заявка на выплату',
        description: transaction.note,
        amountLabel: `${transaction.direction === 'DEBIT' ? '-' : '+'}${transaction.amount} ток.`,
      }))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [producerTransactions]);

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Транзакции продюсера</h1>
        <p className='page__subtitle'>Продажи и заявки на выплаты.</p>
      </header>

      {timeline.length === 0 ? (
        <EmptyState title='Операций пока нет' description='Записи появятся после первых продаж и заявок на выплату.' />
      ) : null}

      {timeline.length > 0 ? (
        <section className='panel grid'>
          <h2 className='page-section__title'>Финансовая лента</h2>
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
          <h2 className='page-section__title'>Заявки на выплаты</h2>
          {payoutRequests.map((request) => (
            <article key={request.id} className='row row--between'>
              <div>
                <strong>{request.amount} ток.</strong>
                <div className='page__subtitle'>{payoutStatusLabels[request.status] ?? request.status}</div>
              </div>
              <small className='page__subtitle'>{new Date(request.createdAt).toLocaleString('ru-RU')}</small>
            </article>
          ))}
        </section>
      ) : null}
    </main>
  );
};
