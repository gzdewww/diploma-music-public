import { SignInForm } from '@/features/auth/sign-in/ui/SignInForm';

export const LoginPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Вход в платформу</h1>
        <p className='page__subtitle'>
          После входа система направит вас в нужный рабочий раздел в зависимости от роли аккаунта.
        </p>
      </header>

      <SignInForm />
    </main>
  );
};

