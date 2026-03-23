import { useGetUsersQuery } from '@/entities/user/api/users.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useAppSelector } from '@/app/providers/store/hooks';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const ProfilePage = () => {
  const sessionUser = useAppSelector(selectSessionUser);
  const usersQuery = useGetUsersQuery();

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Профиль</h1>
        <p className='page__subtitle'>
          P1: расширенное редактирование профиля. Сейчас показан базовый профиль с backend-backed users.
        </p>
      </header>

      {!sessionUser ? <EmptyState title='Сессия не найдена' /> : null}

      {sessionUser ? (
        <section className='panel grid'>
          <div>
            <strong>{sessionUser.displayName}</strong>
          </div>
          <div>{sessionUser.email}</div>
          <div>Роль: {sessionUser.role}</div>
          <div>Баланс: {sessionUser.tokenBalance} ток.</div>
        </section>
      ) : null}

      <section style={{ marginTop: '16px' }}>
        <h2 style={{ margin: '0 0 12px' }}>Пользователи (из backend /users)</h2>
        {usersQuery.isLoading ? <LoadingState /> : null}
        {usersQuery.isError ? <ErrorState message='Не удалось загрузить пользователей.' /> : null}
        {usersQuery.data ? (
          <div className='panel grid'>
            {usersQuery.data.map((user) => (
              <div key={user.id} className='row row--between'>
                <span>
                  {user.displayName} ({user.role.name})
                </span>
                <span>{user.tokenBalance} ток.</span>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </main>
  );
};
