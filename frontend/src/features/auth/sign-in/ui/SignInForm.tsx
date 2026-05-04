import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import {
  useLazyBeginOAuthLoginQuery,
  useLocalLoginMutation,
  useRegisterMutation,
} from '@/entities/session/api/session.api';
import type { AppRole } from '@/entities/session/model/session.types';
import { getTypedErrorMessage } from '@/shared/api/error';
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

const isRegisterForm = (values: FormValues): values is RegisterFormValues => 'confirmPassword' in values;

const resolveAuthError = (error: unknown) =>
  getTypedErrorMessage(error, 'Не удалось завершить вход. Попробуйте еще раз.');

export const SignInForm = ({ mode }: SignInFormProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [localLogin, { isLoading: isLocalLoginLoading }] = useLocalLoginMutation();
  const [registerUser, { isLoading: isRegisterLoading }] = useRegisterMutation();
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

    try {
      if (isRegisterMode) {
        if (!isRegisterForm(values)) {
          return;
        }

        await registerUser({
          email: values.email,
          password: values.password,
          displayName: values.displayName,
        }).unwrap();
      }

      const session = await localLogin({
        email: values.email,
        password: values.password,
      }).unwrap();
      proceedToRoleDestination(session.role);
    } catch (error) {
      setFormError(resolveAuthError(error));
    }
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

  const isBusy = formState.isSubmitting || isLocalLoginLoading || isRegisterLoading || isOauthLoading;
  const progressText = 'Пожалуйста, подождите...';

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

      <header className='auth-card__header'>
        <h2 className='auth-card__title'>{isRegisterMode ? 'Создайте аккаунт' : 'Вход в аккаунт'}</h2>
        <p className='auth-card__subtitle'>
          {isRegisterMode
            ? 'Заполните данные профиля, чтобы перейти к кабинету продюсера.'
            : 'Продолжите работу с каталогом, заказами и студийным кабинетом.'}
        </p>
      </header>

      {formError ? <div className='form-error-banner'>{formError}</div> : null}

      <form className='auth-card__body grid' onSubmit={handleSubmit(onSubmit)}>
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
          {isRegisterMode ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
          <Link to={isRegisterMode ? '/login' : '/register'}>
            {isRegisterMode ? 'Войти' : 'Зарегистрироваться'}
          </Link>
        </p>

        <div className='auth-card__oauth-row row'>
          <Button type='button' variant='ghost' onClick={() => void handleOAuthClick('google')} disabled={isOauthLoading}>
            Войти через Google
          </Button>
          <Button type='button' variant='ghost' onClick={() => void handleOAuthClick('vk')} disabled={isBusy}>
            {isBusy ? progressText : 'Войти через VK'}
          </Button>
        </div>
      </form>
    </div>
  );
};
