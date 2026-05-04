import type { PropsWithChildren } from 'react';

type AuthLayoutVariant = 'login' | 'register';

interface AuthLayoutProps extends PropsWithChildren {
  variant?: AuthLayoutVariant;
}

const authCopy: Record<
  AuthLayoutVariant,
  {
    title: string;
    subtitle: string;
    benefits: string[];
  }
> = {
  login: {
    title: 'Платформа для продажи и лицензирования битов',
    subtitle: 'Войдите в аккаунт, чтобы продолжить работу с каталогом, заказами и выплатами.',
    benefits: [
      'Каталог, лицензии и транзакции доступны в одном рабочем пространстве.',
      'Профиль продюсера связан с опубликованными треками и витриной автора.',
      'Разделы открываются в соответствии с ролью пользователя.',
    ],
  },
  register: {
    title: 'Создайте аккаунт продюсера',
    subtitle: 'Создайте аккаунт и настройте рабочий кабинет после входа.',
    benefits: [
      'Публикуйте треки, добавляйте обложки и материалы лицензий.',
      'Покупки, лицензии и выплаты сохраняются в истории аккаунта.',
      'Вход доступен по email, Google и VK.',
    ],
  },
};

export const AuthLayout = ({ children, variant = 'login' }: AuthLayoutProps) => {
  const copy = authCopy[variant];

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
        <h1 className='page__title page__title--compact'>{copy.title}</h1>
        <p className='page__subtitle'>{copy.subtitle}</p>

        <ul className='auth-layout__benefits'>
          {copy.benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>

        <div className='auth-layout__visual' aria-hidden='true'>
          <span className='auth-layout__visual-disc' />
          <span className='auth-layout__visual-needle' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--one' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--two' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--three' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--four' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--five' />
          <span className='auth-layout__visual-wave auth-layout__visual-wave--six' />
        </div>
      </section>

      <section className='auth-layout__form'>
        {children}
      </section>
    </main>
  );
};
