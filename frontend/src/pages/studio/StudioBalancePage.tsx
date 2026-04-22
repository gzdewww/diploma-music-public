import { useMemo, useState } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import {
  useCreatePayoutRequestMutation,
  useGetPayoutSnapshotQuery,
} from '@/entities/payout/api/payouts.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';

const PAYOUT_MIN_AMOUNT = 1000;

export const StudioBalancePage = () => {
  const user = useAppSelector(selectSessionUser);
  const producerId = user?.id ?? '';

  const { data: snapshot } = useGetPayoutSnapshotQuery(producerId, { skip: !producerId });
  const [createPayoutRequest, { isLoading: isRequestLoading }] = useCreatePayoutRequestMutation();
  const [requestStatus, setRequestStatus] = useState<string | null>(null);

  const grossRevenue = snapshot?.creditedRevenue ?? 0;
  const creditedRevenue = snapshot?.creditedRevenue ?? 0;
  const pendingPayout = snapshot?.pendingPayout ?? 0;
  const availableForPayout = snapshot?.availablePayout ?? 0;

  const canRequestPayout = availableForPayout >= PAYOUT_MIN_AMOUNT;
  const payoutShortfall = useMemo(
    () => Math.max(0, PAYOUT_MIN_AMOUNT - availableForPayout),
    [availableForPayout],
  );

  const handleRequestPayout = async () => {
    if (!user || !canRequestPayout || isRequestLoading) {
      return;
    }

    try {
      const response = await createPayoutRequest({
        producerId: user.id,
        amount: availableForPayout,
        note: 'Payout requested by producer from studio balance page.',
      }).unwrap();

      setRequestStatus(`Payout request for ${response.amount} tokens has been sent. Status: ${response.status}.`);
    } catch {
      setRequestStatus('Failed to send payout request. Please try again later.');
    }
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
          disabled={!canRequestPayout || isRequestLoading}
          onClick={() => void handleRequestPayout()}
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
