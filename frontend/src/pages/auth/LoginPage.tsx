import { useLocation } from 'react-router-dom';
import { SignInForm } from '@/features/auth/sign-in/ui/SignInForm';
import { AuthLayout } from '@/widgets/auth-layout/ui/AuthLayout';

export const LoginPage = () => {
  const location = useLocation();
  const mode = location.pathname === '/register' ? 'register' : 'login';

  return (
    <AuthLayout>
      <SignInForm mode={mode} />
    </AuthLayout>
﻿import { useLocation } from 'react-router-dom';
import { SignInForm } from '@/features/auth/sign-in/ui/SignInForm';

interface LoginLocationState {
  registrationSuccess?: boolean;
  email?: string;
}

export const LoginPage = () => {
  const location = useLocation();
  const locationState = location.state as LoginLocationState | null;
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Вход в платформу</h1>
        <p className='page__subtitle'>
          Обычный вход создаёт продюсерскую сессию. Роли администратора и модератора доступны только через отдельный demo-boundary.
        </p>
      </header>

      {locationState?.registrationSuccess ? (
        <section className='panel grid'>
          <p className='page__subtitle'>
            Аккаунт для {locationState.email ?? 'указанного email'} успешно создан. Теперь войдите в систему.
          </p>
        </section>
      ) : null}

      <SignInForm />
    </main>
  );
};
