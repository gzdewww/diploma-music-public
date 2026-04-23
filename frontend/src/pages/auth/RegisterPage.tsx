import { SignUpForm } from '@/features/auth/sign-up/ui/SignUpForm';

export const RegisterPage = () => {
  return (
    <main className='page'>
      <section className='panel grid'>
        <header className='page__header'>
          <h1 className='page__title'>Регистрация аккаунта</h1>
          <p className='page__subtitle'>
            Пройдите onboarding: создайте профиль, подтвердите контактный email и получите доступ к каталогу и студийным инструментам.
          </p>
        </header>

        <ul className='grid page__subtitle'>
          <li>1. Создайте личный профиль и сохраните контакты.</li>
          <li>2. Настройте роль и рабочий сценарий внутри платформы.</li>
          <li>3. Перейдите ко входу и продолжите работу в приложении.</li>
        </ul>
      </section>

      <SignUpForm />
    </main>
  );
};
