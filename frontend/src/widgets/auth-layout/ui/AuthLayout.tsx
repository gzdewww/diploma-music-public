import type { PropsWithChildren } from 'react';

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <main className='auth-layout page'>
      <div className='auth-scene' aria-hidden='true'>
        <span className='auth-scene__blob auth-scene__blob--one' />
        <span className='auth-scene__blob auth-scene__blob--two' />
        <span className='auth-scene__blob auth-scene__blob--three' />
        <span className='auth-scene__noise' />
      </div>

      <section className='auth-layout__value panel'>
        <p className='auth-layout__eyebrow'>Diploma Music</p>
        <h1 className='page__title page__title--compact'>Платформа для продажи и лицензирования битов</h1>
        <p className='page__subtitle'>Загружайте треки, получайте выплаты и управляйте правами в одном кабинете.</p>

        <ul className='auth-layout__benefits'>
          <li>Прозрачные сделки и история транзакций.</li>
          <li>Профиль продюсера с портфолио и социальным доказательством.</li>
          <li>Безопасный доступ с ролями и персональными маршрутами.</li>
        </ul>

        <div className='auth-layout__proof'>
          <p className='auth-layout__proof-value'>1 200+</p>
          <p className='auth-layout__proof-label'>лицензий оформлено в demo-каталоге</p>
        </div>
      </section>

      <section className='auth-layout__form'>
        {children}
      </section>
    </main>
  );
};
