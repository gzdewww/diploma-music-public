import { SignInForm } from '@/features/auth/sign-in/ui/SignInForm';

export const LoginPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Вход в платформу</h1>
        <p className='page__subtitle'>
          Для MVP auth работает в режиме стенда. Контракт backend авторизации помечен как pending.
        </p>
      </header>

      <SignInForm />
    </main>
  );
};
