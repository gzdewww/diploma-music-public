import { SignInForm } from '@/features/auth/sign-in/ui/SignInForm';

export const LoginPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Вход в платформу</h1>
        <p className='page__subtitle'>
          Обычный вход создаёт продюсерскую сессию. Роли администратора и модератора доступны только через отдельный demo-boundary.
        </p>
      </header>

      <SignInForm />
    </main>
  );
};


