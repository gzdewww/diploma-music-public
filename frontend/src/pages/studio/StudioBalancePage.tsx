import { useMemo } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectRevenueByProducer } from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';

const PLATFORM_COMMISSION = 0.15;

export const StudioBalancePage = () => {
  const user = useAppSelector(selectSessionUser);
  const grossRevenue = useAppSelector(selectRevenueByProducer(user?.displayName ?? ''));

  const netRevenue = useMemo(
    () => Math.floor(grossRevenue * (1 - PLATFORM_COMMISSION)),
    [grossRevenue],
  );

  const canRequestPayout = netRevenue >= 1000;

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Баланс и выплаты</h1>
        <p className='page__subtitle'>Комиссия платформы: 15%. Минимальный payout: 1000 токенов.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{grossRevenue} ток.</strong>
          <span className='kpi-label'>Валовая выручка</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong className='kpi-value'>{netRevenue} ток.</strong>
          <span className='kpi-label'>Доступно к выплате</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{canRequestPayout ? 'Доступно' : 'Недоступно'}</strong>
          <span className='kpi-label'>Статус payout</span>
        </article>
      </section>

      <section className='panel'>
        <button className='button button--primary' type='button' disabled={!canRequestPayout}>
          <span className='button__content'>
            <span className='button__label'>Запросить выплату</span>
          </span>
        </button>
        {!canRequestPayout ? (
          <p className='page__subtitle'>Нужно накопить минимум 1000 токенов.</p>
        ) : (
          <p className='page__subtitle'>Запрос будет отправлен в модерацию финансовых операций.</p>
        )}
      </section>
    </main>
  );
};

