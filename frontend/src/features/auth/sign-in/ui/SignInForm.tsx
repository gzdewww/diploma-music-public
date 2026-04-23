import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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

type AuthMode = 'login' | 'register';

const signInSchema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
});

const registerSchema = signInSchema.extend({
  displayName: z.string().min(2, 'Введите имя от 2 символов'),
  confirmPassword: z.string(),
}).superRefine((values, context) => {
  if (values.password !== values.confirmPassword) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Пароли не совпадают',
      path: ['confirmPassword'],
    });
  }
});

type SignInFormValues = z.infer<typeof signInSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;
type FormValues = SignInFormValues | RegisterFormValues;

interface LocationState {
  from?: string;
}

interface SignInFormProps {
  mode: AuthMode;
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

const isRegisterForm = (values: FormValues): values is RegisterFormValues => 'confirmPassword' in values;

const resolveAuthError = (error: unknown) => {
  if (typeof error === 'object' && error && 'data' in error) {
    const data = (error as { data?: { message?: string } }).data;
    if (data?.message) {
      return data.message;
    }
  }

  return 'Не удалось завершить вход. Попробуйте ещё раз.';
};

export const SignInForm = ({ mode }: SignInFormProps) => {
  const isMockMode = env.useLocalData && import.meta.env.DEV;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [localLogin, { isLoading: isLocalLoginLoading }] = useLocalLoginMutation();
  const [requestOAuth, { isFetching: isOauthLoading }] = useLazyBeginOAuthLoginQuery();

  const isRegisterMode = mode === 'register';
  const activeSchema = useMemo(() => (isRegisterMode ? registerSchema : signInSchema), [isRegisterMode]);

  const { handleSubmit, register, formState } = useForm<FormValues>({
    resolver: zodResolver(activeSchema),
    defaultValues: isRegisterMode
      ? { email: '', password: '', displayName: '', confirmPassword: '' }
      : { email: '', password: '' },
  });

  const proceedToRoleDestination = (role: AppRole) => {
    const fallback = getRoleDestination(role);
    const targetPath = (location.state as LocationState | null)?.from ?? fallback;
    navigate(targetPath, { replace: true });
  };

  const onSubmit = async (values: FormValues) => {
    setFormError(null);

    if (isRegisterMode) {
      if (!isRegisterForm(values)) {
        return;
      }

      const role: AppRole = 'PRODUCER';
      dispatch(setSession(createSessionPayload({ email: values.email, displayName: values.displayName, role })));
      proceedToRoleDestination(role);
      return;
    }

    if (isMockMode) {
      const role: AppRole = 'PRODUCER';
      dispatch(setSession(createSessionPayload({ email: values.email, displayName: values.email.split('@')[0], role })));
      proceedToRoleDestination(role);
      return;
    }

    try {
      const session = await localLogin(values as SignInFormValues).unwrap();
      proceedToRoleDestination(session.role);
    } catch (error) {
      setFormError(resolveAuthError(error));
    }
  };

  const handleDemoRoleSignIn = (role: AppRole, email: string, displayName: string) => {
    dispatch(setSession(createSessionPayload({ email, displayName, role })));
    proceedToRoleDestination(role);
  };

  const handleOAuthClick = async (provider: 'google' | 'vk') => {
    setFormError(null);

    try {
      const response = await requestOAuth(provider).unwrap();
      const authorizationUrl = new URL(response, env.apiBaseUrl).toString();
      window.location.assign(authorizationUrl);
    } catch {
      setFormError('OAuth вход временно недоступен. Используйте email и пароль.');
    }
  };


  const registerErrors = formState.errors as Partial<Record<keyof RegisterFormValues, { message?: string }>>;

  const isBusy = formState.isSubmitting || isLocalLoginLoading || isOauthLoading;
  const progressText = 'Пожалуйста, подождите…';

  return (
    <div className='auth-card panel grid'>
      <div className='auth-card__switch row'>
        <Link className={`auth-card__switch-link ${!isRegisterMode ? 'is-active' : ''}`} to='/login'>
          Вход
        </Link>
        <Link className={`auth-card__switch-link ${isRegisterMode ? 'is-active' : ''}`} to='/register'>
          Регистрация
        </Link>
      </div>

      {formError ? <div className='form-error-banner'>{formError}</div> : null}

      <form className='grid' onSubmit={handleSubmit(onSubmit)}>
        {isRegisterMode ? (
          <Input
            label='Имя'
            placeholder='Как к вам обращаться'
            hint='Имя будет видно в вашем профиле.'
            error={registerErrors.displayName?.message}
            autoComplete='name'
            {...register('displayName')}
          />
        ) : null}

        <Input
          label='Email'
          placeholder='you@example.com'
          hint='Используйте email, на который зарегистрирован аккаунт.'
          error={formState.errors.email?.message}
          autoComplete='email'
          {...register('email')}
        />

        <Input
          label='Пароль'
          placeholder='Введите пароль'
          error={formState.errors.password?.message}
          autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
          type='password'
          {...register('password')}
        />

        {isRegisterMode ? (
          <Input
            label='Повторите пароль'
            placeholder='Повторите пароль'
            error={registerErrors.confirmPassword?.message}
            autoComplete='new-password'
            type='password'
            {...register('confirmPassword')}
          />
        ) : (
          <Link className='auth-card__forgot-link' to='/login'>
            Забыли пароль?
          </Link>
        )}

        <Button type='submit' disabled={isBusy}>
          {isBusy ? progressText : isRegisterMode ? 'Создать аккаунт' : 'Войти'}
        </Button>

        <p className='page__subtitle'>
          Нет аккаунта? <Link to='/register'>Зарегистрироваться</Link>
        </p>

        {!isMockMode ? (
          <div className='row'>
            <Button type='button' variant='ghost' onClick={() => handleOAuthClick('google')} disabled={isOauthLoading}>
              Войти через Google
            </Button>
            <Button type='button' variant='ghost' onClick={() => handleOAuthClick('vk')} disabled={isBusy}>
              {isBusy ? progressText : 'Войти через VK'}
            </Button>
          </div>
        ) : null}
      </form>

      {isMockMode ? (
        <details className='auth-demo panel'>
          <summary>Demo access</summary>
          <p className='page__subtitle'>Только для локальной проверки ролей staff.</p>
          <div className='row'>
            {demoRoleOptions.map((option) => (
              <Button
                key={option.role}
                type='button'
                variant='ghost'
                disabled={isBusy}
                onClick={() => handleDemoRoleSignIn(option.role, option.email, option.displayName)}
              >
                {isBusy ? progressText : option.label}
              </Button>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
};
