import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/providers/store/hooks';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import { setSession } from '@/entities/session/model/session.slice';
import type { AppRole } from '@/entities/session/model/session.types';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';
import { Select } from '@/shared/ui/select/Select';

const roleOptions: Array<{ label: string; value: AppRole }> = [
  { label: 'Покупатель', value: 'BUYER' },
  { label: 'Продюсер', value: 'PRODUCER' },
  { label: 'Модератор', value: 'MODERATOR' },
  { label: 'Администратор', value: 'ADMIN' },
];

const signInSchema = z.object({
  email: z.string().email('Нужен корректный email'),
  displayName: z.string().min(2, 'Минимум 2 символа'),
  role: z.enum(['ADMIN', 'MODERATOR', 'PRODUCER', 'BUYER']),
});

type SignInFormValues = z.infer<typeof signInSchema>;

interface LocationState {
  from?: string;
}

export const SignInForm = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { handleSubmit, register, formState } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      displayName: '',
      role: 'BUYER',
    },
  });

  const onSubmit = (values: SignInFormValues) => {
    dispatch(
      setSession({
        id: `${values.email.toLowerCase()}-${values.role.toLowerCase()}`,
        displayName: values.displayName,
        email: values.email,
        role: values.role,
        isVerified: values.role === 'PRODUCER',
        tokenBalance: 250,
      }),
    );

    const fallback = getRoleDestination(values.role);
    const targetPath = (location.state as LocationState | null)?.from ?? fallback;
    navigate(targetPath, { replace: true });
  };

  return (
    <form className='panel grid' onSubmit={handleSubmit(onSubmit)}>
      <Input
        label='Email'
        placeholder='producer@mail.com'
        hint='Используется как идентификатор локальной сессии.'
        error={formState.errors.email?.message}
        autoComplete='email'
        {...register('email')}
      />

      <Input
        label='Display name'
        placeholder='fortuunn5'
        hint='Имя отображается в каталоге и в личном workspace.'
        error={formState.errors.displayName?.message}
        autoComplete='nickname'
        {...register('displayName')}
      />

      <Select
        label='Роль аккаунта'
        hint='Роль определяет стартовую страницу после входа.'
        options={roleOptions}
        error={formState.errors.role?.message}
        {...register('role')}
      />

      <Button type='submit' disabled={formState.isSubmitting}>
        {formState.isSubmitting ? 'Вход...' : 'Войти в платформу'}
      </Button>
    </form>
  );
};
