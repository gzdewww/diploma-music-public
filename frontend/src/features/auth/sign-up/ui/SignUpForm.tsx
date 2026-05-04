import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useRegisterMutation } from '@/entities/session/api/session.api';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';

const passwordSchema = z
  .string()
  .min(8, 'Минимум 8 символов')
  .regex(/[A-Z]/, 'Добавьте хотя бы одну заглавную букву')
  .regex(/[a-z]/, 'Добавьте хотя бы одну строчную букву')
  .regex(/\d/, 'Добавьте хотя бы одну цифру');

const signUpSchema = z
  .object({
    email: z.string().email('Нужен корректный email'),
    password: passwordSchema,
    confirmPassword: z.string(),
    displayName: z.string().trim().min(2, 'Минимум 2 символа').max(32, 'Максимум 32 символа'),
    agreement: z.boolean().refine((value) => value, 'Нужно согласиться с условиями'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Пароли должны совпадать',
  });

type SignUpFormValues = z.infer<typeof signUpSchema>;

export const SignUpForm = () => {
  const navigate = useNavigate();
  const [registerUser, { isLoading }] = useRegisterMutation();

  const { handleSubmit, register, formState } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      agreement: false,
    },
  });

  const onSubmit = async (values: SignUpFormValues) => {
    await registerUser({
      email: values.email,
      password: values.password,
      displayName: values.displayName,
    }).unwrap();

    navigate('/login', {
      replace: true,
      state: { registrationSuccess: true, email: values.email },
    });
  };

  return (
    <form className='auth-card panel grid' onSubmit={handleSubmit(onSubmit)}>
      <div className='auth-card__switch row'>
        <Link className='auth-card__switch-link' to='/login'>
          Вход
        </Link>
        <Link className='auth-card__switch-link is-active' to='/register'>
          Регистрация
        </Link>
      </div>

      <header className='auth-card__header'>
        <h2 className='auth-card__title'>Регистрация аккаунта</h2>
        <p className='auth-card__subtitle'>
          Создайте профиль для публикации, покупки и лицензирования инструменталов.
        </p>
      </header>

      <Input label='Имя профиля' placeholder='beatmaker_neo' error={formState.errors.displayName?.message} autoComplete='nickname' {...register('displayName')} />

      <Input label='Email' placeholder='producer@mail.com' error={formState.errors.email?.message} autoComplete='email' {...register('email')} />

      <Input
        label='Пароль'
        placeholder='••••••••'
        hint='Минимум 8 символов, минимум одна заглавная/строчная буква и цифра.'
        error={formState.errors.password?.message}
        autoComplete='new-password'
        type='password'
        {...register('password')}
      />

      <Input
        label='Повторите пароль'
        placeholder='••••••••'
        error={formState.errors.confirmPassword?.message}
        autoComplete='new-password'
        type='password'
        {...register('confirmPassword')}
      />

      <label className='field'>
        <span className='row'>
          <input type='checkbox' {...register('agreement')} />
          <span className='page__subtitle'>Согласен с условиями использования и обработкой данных.</span>
        </span>
        {formState.errors.agreement?.message ? <span className='field__error'>{formState.errors.agreement.message}</span> : null}
      </label>

      <Button type='submit' disabled={formState.isSubmitting || isLoading}>
        {formState.isSubmitting || isLoading ? 'Создаём аккаунт...' : 'Создать аккаунт'}
      </Button>

      <p className='page__subtitle'>
        Уже есть аккаунт? <Link to='/login'>Войти</Link>
      </p>
    </form>
  );
};
