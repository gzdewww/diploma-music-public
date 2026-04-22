import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  selectPurchaseCount,
  selectPurchases,
  selectTransactions,
} from '@/entities/order/model/order.selectors';
import { addTransactions } from '@/entities/order/model/order.slice';
import {
  selectModerationActionHistory,
  selectModerationQueueStats,
  selectModerationReportsSorted,
} from '@/entities/moderation/model/moderation.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { changeTokenBalanceBy } from '@/entities/session/model/session.slice';
import { selectBlockedUserProfiles } from '@/entities/user/model/userProfile.selectors';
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

  const purchases = useAppSelector(selectPurchases);
  const purchaseCount = useAppSelector(selectPurchaseCount);
  const transactions = useAppSelector(selectTransactions);
  const sessionUser = useAppSelector(selectSessionUser);
  const moderationStats = useAppSelector(selectModerationQueueStats);
  const moderationReports = useAppSelector(selectModerationReportsSorted);
  const moderationActions = useAppSelector(selectModerationActionHistory);
  const blockedProfiles = useAppSelector(selectBlockedUserProfiles);

  const [recipientDisplayName, setRecipientDisplayName] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [grantAmount, setGrantAmount] = useState<number>(500);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const turnover = purchases.reduce((acc, purchase) => acc + purchase.total, 0);

  const recentGrants = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === 'ADMIN_GRANT')
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 8);
  }, [transactions]);

  const handleGrant = () => {
    const name = recipientDisplayName.trim();

    if (!name) {
      setStatusMessage('Укажите имя получателя.');
      return;
    }

    if (!Number.isFinite(grantAmount) || grantAmount <= 0) {
      setStatusMessage('Сумма начисления должна быть больше 0.');
      return;
    }

    const normalizedId =
      recipientId.trim() || `user:${name.toLowerCase().replace(/\s+/g, '-')}`;

    const createdAt = new Date().toISOString();

    dispatch(
      addTransactions([
        {
          id: `txn-admin-grant-${createdAt}`,
          createdAt,
          userId: normalizedId,
          userDisplayName: name,
          type: 'ADMIN_GRANT',
          direction: 'CREDIT',
          amount: grantAmount,
          status: 'COMPLETED',
          note: 'Администратор начислил токены вручную (mock boundary).',
        },
      ]),
    );

    const isSessionRecipient =
      sessionUser &&
      (sessionUser.id === normalizedId ||
        sessionUser.displayName.toLowerCase() === name.toLowerCase());

    if (isSessionRecipient) {
      dispatch(changeTokenBalanceBy(grantAmount));
    }

    setStatusMessage(
      `Начислено ${grantAmount} ток. пользователю ${name}.`,
    );
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title page__title--dense'>Админ-обзор</h1>
        <p className='page__subtitle'>Операционный центр: финансы, модерация и audit-friendly история действий.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong>{purchaseCount}</strong>
          <span>Покупки</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{turnover} ток.</strong>
          <span>Оборот платформы</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{moderationStats.open}</strong>
          <span>Новые репорты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{moderationStats.inReview}</strong>
          <span>Репорты в работе</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{blockedProfiles.length}</strong>
          <span>Ограниченные профили</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{moderationActions.length}</strong>
          <span>Модерационные действия</span>
        </article>
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Начисление токенов</h2>
        <p className='page__subtitle'>
          Mock boundary: операция пишет transaction record. Баланс обновляется автоматически только для активной сессии получателя.
        </p>

        <Input
          label='Display name получателя'
          placeholder='Например: guest.session'
          value={recipientDisplayName}
          onChange={(event) => setRecipientDisplayName(event.target.value)}
        />

        <Input
          label='User ID (опционально)'
          placeholder='Если пусто, будет сгенерирован из имени'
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
          <Button type='button' onClick={handleGrant}>
            Начислить токены
          </Button>
        </div>

        {statusMessage ? <p className='page__subtitle'>{statusMessage}</p> : null}
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Репорты под контролем</h2>

        {moderationReports.length === 0 ? (
          <p className='page__subtitle'>Репортов пока нет.</p>
        ) : (
          moderationReports.slice(0, 10).map((report) => (
            <article key={report.id} className='row row--between'>
              <div>
                <strong>{report.targetLabel}</strong>
                <div className='page__subtitle'>
                  {report.reason} • {moderationStatusLabel[report.status]}
                </div>
              </div>
              <small className='page__subtitle'>
                {new Date(report.updatedAt).toLocaleString('ru-RU')}
              </small>
            </article>
          ))
        )}
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>История модерационных действий</h2>

        {moderationActions.length === 0 ? (
          <p className='page__subtitle'>Действий пока нет.</p>
        ) : (
          moderationActions.slice(0, 14).map((action) => (
            <article key={action.id} className='row row--between'>
              <div>
                <strong>{action.actionType}</strong>
                <div className='page__subtitle'>{action.targetLabel}</div>
                <small className='page__subtitle'>{action.note}</small>
              </div>
              <small className='page__subtitle'>
                {new Date(action.createdAt).toLocaleString('ru-RU')} • {action.actorDisplayName}
              </small>
            </article>
          ))
        )}
      </section>

      <section className='panel grid'>
        <h2 className='page-section__title'>Последние начисления</h2>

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
