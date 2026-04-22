import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/providers/store/hooks';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import { setSession } from '@/entities/session/model/session.slice';
import type { AppRole } from '@/entities/session/model/session.types';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';

const signInSchema = z.object({
  email: z.string().email('Нужен корректный email'),
  displayName: z.string().min(2, 'Минимум 2 символа'),
});

type SignInFormValues = z.infer<typeof signInSchema>;

interface LocationState {
  from?: string;
}

const createSessionPayload = (payload: { email: string; displayName: string; role: AppRole }) => ({
  id: payload.email.toLowerCase(),
  displayName: payload.displayName,
  email: payload.email,
  role: payload.role,
  isVerified: payload.role === 'PRODUCER',
  tokenBalance: payload.role === 'BUYER' ? 300 : 250,
  avatarUrl: null,
});

const demoRoleOptions: Array<{ role: AppRole; label: string; email: string; displayName: string }> = [
  {
    role: 'BUYER',
    label: 'Demo: Покупатель',
    email: 'buyer.demo@local.test',
    displayName: 'buyer.demo',
  },
  {
    role: 'MODERATOR',
    label: 'Demo: Модератор',
    email: 'moderator.demo@local.test',
    displayName: 'moderator.demo',
  },
  {
    role: 'ADMIN',
    label: 'Demo: Админ',
    email: 'admin.demo@local.test',
    displayName: 'admin.demo',
  },
];

export const SignInForm = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { handleSubmit, register, formState } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      displayName: '',
    },
  });

  const proceedToRoleDestination = (role: AppRole) => {
    const fallback = getRoleDestination(role);
    const targetPath = (location.state as LocationState | null)?.from ?? fallback;
    navigate(targetPath, { replace: true });
  };

  const onSubmit = (values: SignInFormValues) => {
    const role: AppRole = 'PRODUCER';

    dispatch(
      setSession(
        createSessionPayload({
          email: values.email,
          displayName: values.displayName,
          role,
        }),
      ),
    );

    proceedToRoleDestination(role);
  };

  const handleDemoRoleSignIn = (role: AppRole, email: string, displayName: string) => {
    dispatch(
      setSession(
        createSessionPayload({
          email,
          displayName,
          role,
        }),
      ),
    );

    proceedToRoleDestination(role);
  };

  return (
    <>
      <form className='panel grid' onSubmit={handleSubmit(onSubmit)}>
        <Input
          label='Email'
          placeholder='producer@mail.com'
          hint='Обычный вход создаёт сессию пользователя с ролью Producer по требованиям продукта.'
          error={formState.errors.email?.message}
          autoComplete='email'
          {...register('email')}
        />

        <Input
          label='Display name'
          placeholder='fortuunn5'
          hint='Имя отображается в каталоге, карточках треков и в личном workspace.'
          error={formState.errors.displayName?.message}
          autoComplete='nickname'
          {...register('displayName')}
        />

        <Button type='submit' disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Вход...' : 'Войти как продюсер'}
        </Button>
      </form>

      {env.useLocalData ? (
        <section className='panel grid'>
          <h2 className='page-section__title page-section__title--compact'>Demo boundary: staff access</h2>
          <p className='page__subtitle'>
            Этот блок доступен только в mock/local режиме и не является частью обычной регистрации.
          </p>
          <div className='row'>
            {demoRoleOptions.map((option) => (
              <Button
                key={option.role}
                type='button'
                variant='ghost'
                onClick={() => handleDemoRoleSignIn(option.role, option.email, option.displayName)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
};

