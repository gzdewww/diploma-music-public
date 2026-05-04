import { SignUpForm } from '@/features/auth/sign-up/ui/SignUpForm';
import { AuthLayout } from '@/widgets/auth-layout/ui/AuthLayout';

export const RegisterPage = () => {
  return (
    <AuthLayout variant='register'>
      <SignUpForm />
    </AuthLayout>
  );
};
