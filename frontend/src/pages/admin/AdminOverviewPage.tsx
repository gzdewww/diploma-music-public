import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { useGetReportsQuery } from '@/entities/report/api/reports.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { changeTokenBalanceBy } from '@/entities/session/model/session.slice';
import { useAdminCreditMutation, useGetTransactionsQuery } from '@/entities/transaction/api/transactions.api';
import { useGetUsersQuery } from '@/entities/user/api/users.api';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';

const GRANT_PRESETS = [250, 500, 1000, 2500] as const;

const moderationStatusLabel = {
  OPEN: 'Новый',
  IN_REVIEW: 'В работе',
  RESOLVED: 'Решен',
  REJECTED: 'Отклонен',
} as const;

export const AdminOverviewPage = () => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const { data: users = [] } = useGetUsersQuery();
  const { data: reports = [] } = useGetReportsQuery();
  const { data: transactions = [] } = useGetTransactionsQuery(sessionUser?.id ?? '', { skip: !sessionUser?.id });
  const [adminCredit, { isLoading: isGranting }] = useAdminCreditMutation();

  const [recipientDisplayName, setRecipientDisplayName] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [grantAmount, setGrantAmount] = useState<number>(500);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const reportStats = useMemo(() => {
    return {
      open: reports.filter((report) => report.status === 'OPEN').length,
      inReview: reports.filter((report) => report.status === 'IN_REVIEW').length,
      resolved: reports.filter((report) => report.status === 'RESOLVED').length,
    };
  }, [reports]);

  const recentGrants = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === 'ADMIN_GRANT')
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 8);
  }, [transactions]);

  const handleGrant = async () => {
    const name = recipientDisplayName.trim();
    const normalizedId = recipientId.trim();

    if (!name) {
      setStatusMessage('Укажите имя получателя.');
      return;
    }

    if (!normalizedId) {
      setStatusMessage('Укажите User ID получателя.');
      return;
    }

    if (!Number.isFinite(grantAmount) || grantAmount <= 0) {
      setStatusMessage('Сумма начисления должна быть больше 0.');
      return;
    }

    try {
      const transaction = await adminCredit({
        userId: normalizedId,
        amount: grantAmount,
        note: `Начисление администратором: ${name}`,
      }).unwrap();

      if (sessionUser?.id === normalizedId) {
        dispatch(changeTokenBalanceBy(Number(transaction.amount)));
      }

      setStatusMessage(`Начислено ${grantAmount} ток. пользователю ${name}.`);
    } catch {
      setStatusMessage('Не удалось начислить токены.');
    }
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title page__title--dense'>Админ-обзор</h1>
        <p className='page__subtitle'>Операционный центр: пользователи, репорты и начисления.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong>{users.length}</strong>
          <span>Пользователи</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{reports.length}</strong>
          <span>Репорты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{reportStats.open}</strong>
          <span>Новые репорты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{reportStats.inReview}</strong>
          <span>Репорты в работе</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{reportStats.resolved}</strong>
          <span>Решенные репорты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{transactions.length}</strong>
          <span>Мои начисления</span>
        </article>
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Начисление токенов</h2>
        <p className='page__subtitle'>Укажите получателя и сумму начисления.</p>

        <Input
          label='Имя получателя'
          placeholder='Имя из списка пользователей'
          value={recipientDisplayName}
          onChange={(event) => setRecipientDisplayName(event.target.value)}
        />

        <Input
          label='User ID'
          placeholder='UUID пользователя'
          value={recipientId}
          onChange={(event) => setRecipientId(event.target.value)}
        />

        <div className='row'>
          {GRANT_PRESETS.map((preset) => (
            <Button
              key={preset}
              type='button'
              variant={grantAmount === preset ? 'primary' : 'ghost'}
              onClick={() => setGrantAmount(preset)}
            >
              {preset} ток.
            </Button>
          ))}
        </div>

        <div className='row'>
          <Button type='button' disabled={isGranting} onClick={() => void handleGrant()}>
            {isGranting ? 'Начисляем...' : 'Начислить токены'}
          </Button>
        </div>

        {statusMessage ? <p className='page__subtitle'>{statusMessage}</p> : null}
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Репорты под контролем</h2>

        {reports.length === 0 ? (
          <p className='page__subtitle'>Репортов пока нет.</p>
        ) : (
          reports.slice(0, 10).map((report) => (
            <article key={report.id} className='row row--between'>
              <div>
                <strong>{report.targetType} · {report.targetId}</strong>
                <div className='page__subtitle'>
                  {report.reason} · {moderationStatusLabel[report.status]}
                </div>
              </div>
              <small className='page__subtitle'>
                {new Date(report.createdAt).toLocaleString('ru-RU')}
              </small>
            </article>
          ))
        )}
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Последние начисления текущего администратора</h2>

        {recentGrants.length === 0 ? (
          <p className='page__subtitle'>Начислений пока нет.</p>
        ) : (
          recentGrants.map((grant) => (
            <article key={grant.id} className='row row--between'>
              <div>
                <strong>{grant.userDisplayName}</strong>
                <div className='page__subtitle'>{grant.amount} ток.</div>
              </div>
              <small className='page__subtitle'>
                {new Date(grant.createdAt).toLocaleString('ru-RU')}
              </small>
            </article>
          ))
        )}
      </section>
    </main>
  );
};
