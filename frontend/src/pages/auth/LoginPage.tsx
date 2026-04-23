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
  );
};
