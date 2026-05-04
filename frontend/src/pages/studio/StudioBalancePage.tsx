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
        note: 'Заявка на выплату от продюсера.',
      }).unwrap();

      setRequestStatus(`Заявка на выплату ${response.amount} ток. отправлена.`);
    } catch {
      setRequestStatus('Не удалось отправить заявку на выплату. Повторите попытку позже.');
    }
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Баланс и выплаты</h1>
        <p className='page__subtitle'>Комиссия уже учтена в продажах. Минимальная выплата: 1000 токенов.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{grossRevenue} ток.</strong>
          <span className='kpi-label'>Продажи лицензий</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{creditedRevenue} ток.</strong>
          <span className='kpi-label'>Начислено продюсеру</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{pendingPayout} ток.</strong>
          <span className='kpi-label'>Ожидает выплаты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{availableForPayout} ток.</strong>
          <span className='kpi-label'>Доступно к выводу</span>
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
            <span className='button__label'>Запросить выплату</span>
          </span>
        </button>

        {!canRequestPayout ? (
          <p className='page__subtitle'>До минимальной выплаты не хватает {payoutShortfall} ток.</p>
        ) : (
          <p className='page__subtitle'>Можно запросить выплату {availableForPayout} ток.</p>
        )}

        {requestStatus ? <p className='page__subtitle'>{requestStatus}</p> : null}
      </section>
    </main>
  );
};
