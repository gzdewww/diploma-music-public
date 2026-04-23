import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/providers/store/hooks';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import {
  useLazyBeginOAuthLoginQuery,
  useLocalLoginMutation,
} from '@/entities/session/api/session.api';
import { setSession } from '@/entities/session/model/session.slice';
import type { AppRole } from '@/entities/session/model/session.types';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';

const signInSchema = z.object({
  email: z.string().email('Нужен корректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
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
  { role: 'BUYER', label: 'Demo: Покупатель', email: 'buyer.demo@local.test', displayName: 'buyer.demo' },
  { role: 'MODERATOR', label: 'Demo: Модератор', email: 'moderator.demo@local.test', displayName: 'moderator.demo' },
  { role: 'ADMIN', label: 'Demo: Админ', email: 'admin.demo@local.test', displayName: 'admin.demo' },
];

export const SignInForm = () => {
  const isMockMode = env.useLocalData && import.meta.env.DEV;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [localLogin, { isLoading: isLocalLoginLoading }] = useLocalLoginMutation();
  const [requestOAuth, { isFetching: isOauthLoading }] = useLazyBeginOAuthLoginQuery();

  const { handleSubmit, register, formState } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const proceedToRoleDestination = (role: AppRole) => {
    const fallback = getRoleDestination(role);
    const targetPath = (location.state as LocationState | null)?.from ?? fallback;
    navigate(targetPath, { replace: true });
  };

  const onSubmit = async (values: SignInFormValues) => {
    if (isMockMode) {
      const role: AppRole = 'PRODUCER';
      dispatch(setSession(createSessionPayload({ email: values.email, displayName: values.email.split('@')[0], role })));
      proceedToRoleDestination(role);
      return;
    }

    const session = await localLogin(values).unwrap();
    proceedToRoleDestination(session.role);
  };

  const handleDemoRoleSignIn = (role: AppRole, email: string, displayName: string) => {
    dispatch(setSession(createSessionPayload({ email, displayName, role })));
    proceedToRoleDestination(role);
  };

  const handleOAuthClick = async (provider: 'google' | 'vk') => {
    const response = await requestOAuth(provider).unwrap();
    const authorizationUrl = new URL(response, env.apiBaseUrl).toString();
    window.location.assign(authorizationUrl);
  };

  return (
    <>
      <form className='panel grid' onSubmit={handleSubmit(onSubmit)}>
        <Input
          label='Email'
          placeholder='producer@mail.com'
          hint='В production используется backend-flow и проверка сессии через API.'
          error={formState.errors.email?.message}
          autoComplete='email'
          {...register('email')}
        />

        <Input
          label='Пароль'
          placeholder='********'
          error={formState.errors.password?.message}
          autoComplete='current-password'
          type='password'
          {...register('password')}
        />

        <Button type='submit' disabled={formState.isSubmitting || isLocalLoginLoading}>
          {formState.isSubmitting || isLocalLoginLoading ? 'Вход...' : 'Войти'}
        </Button>

        <p className='page__subtitle'>
          Нет аккаунта? <Link to='/register'>Зарегистрироваться</Link>
        </p>

        {!isMockMode ? (
          <div className='row'>
            <Button type='button' variant='ghost' onClick={() => handleOAuthClick('google')} disabled={isOauthLoading}>
              Войти через Google
            </Button>
            <Button type='button' variant='ghost' onClick={() => handleOAuthClick('vk')} disabled={isOauthLoading}>
              Войти через VK
            </Button>
          </div>
        ) : null}
      </form>

      {isMockMode ? (
        <section className='panel grid'>
          <h2 className='page-section__title page-section__title--compact'>Demo режим: staff access</h2>
          <p className='page__subtitle'>Mock-вход изолирован в demo-режиме и не используется в production.</p>
          <div className='row'>
            {demoRoleOptions.map((option) => (
              <Button key={option.role} type='button' variant='ghost' onClick={() => handleDemoRoleSignIn(option.role, option.email, option.displayName)}>
                {option.label}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
};
