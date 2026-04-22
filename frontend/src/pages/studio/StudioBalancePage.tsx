import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addPayoutRequest, addTransactions } from '@/entities/order/model/order.slice';
import {
  selectAvailablePayoutByProducer,
  selectGrossRevenueByProducer,
  selectPendingPayoutByProducer,
  selectRevenueByProducer,
} from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';

const PAYOUT_MIN_AMOUNT = 1000;

export const StudioBalancePage = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);
  const producerName = user?.displayName ?? '';

  const grossRevenue = useAppSelector(selectGrossRevenueByProducer(producerName));
  const creditedRevenue = useAppSelector(selectRevenueByProducer(producerName));
  const pendingPayout = useAppSelector(selectPendingPayoutByProducer(producerName));
  const availableForPayout = useAppSelector(selectAvailablePayoutByProducer(producerName));

  const [requestStatus, setRequestStatus] = useState<string | null>(null);

  const canRequestPayout = availableForPayout >= PAYOUT_MIN_AMOUNT;
  const payoutShortfall = useMemo(
    () => Math.max(0, PAYOUT_MIN_AMOUNT - availableForPayout),
    [availableForPayout],
  );

  const handleRequestPayout = () => {
    if (!user || !canRequestPayout) {
      return;
    }

    const createdAt = new Date().toISOString();
    const requestId = `payout-${Date.now()}`;
    const requestAmount = availableForPayout;

    dispatch(
      addPayoutRequest({
        id: requestId,
        createdAt,
        producerId: user.id,
        producerDisplayName: user.displayName,
        amount: requestAmount,
        status: 'PENDING',
      }),
    );

    dispatch(
      addTransactions([
        {
          id: `txn-${requestId}`,
          createdAt,
          userId: user.id,
          userDisplayName: user.displayName,
          type: 'PAYOUT_REQUEST',
          direction: 'DEBIT',
          amount: requestAmount,
          status: 'PENDING',
          note: 'Payout request sent to financial review (mock boundary).',
        },
      ]),
    );

    setRequestStatus(`Payout request for ${requestAmount} tokens has been sent. Status: PENDING.`);
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Balance and payouts</h1>
        <p className='page__subtitle'>Platform fee is already reflected in sales. Minimum payout: 1000 tokens.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{grossRevenue} tokens</strong>
          <span className='kpi-label'>Gross license sales</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{creditedRevenue} tokens</strong>
          <span className='kpi-label'>Credited to producer</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{pendingPayout} tokens</strong>
          <span className='kpi-label'>Pending payout</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{availableForPayout} tokens</strong>
          <span className='kpi-label'>Available for payout</span>
        </article>
      </section>

      <section className='panel'>
        <button
          className='button button--primary'
          type='button'
          disabled={!canRequestPayout}
          onClick={handleRequestPayout}
        >
          <span className='button__content'>
            <span className='button__label'>Request payout</span>
          </span>
        </button>

        {!canRequestPayout ? (
          <p className='page__subtitle'>You need {payoutShortfall} more tokens to request payout.</p>
        ) : (
          <p className='page__subtitle'>A payout request for {availableForPayout} tokens will be submitted.</p>
        )}

        {requestStatus ? <p className='page__subtitle'>{requestStatus}</p> : null}
      </section>
    </main>
  );
};
