import { useGetUsersQuery } from '@/entities/user/api/users.api';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const ModerationDashboardPage = () => {
  const usersQuery = useGetUsersQuery();

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title page__title--dense'>Модерация</h1>
        <p className='page__subtitle'>Очередь пользователей и контроль ролей платформы.</p>
      </header>

      {usersQuery.isLoading ? <LoadingState /> : null}
      {usersQuery.isError ? <ErrorState message='Не удалось загрузить данные модерации.' /> : null}

      {usersQuery.data?.length ? (
        <section className='panel grid'>
          {usersQuery.data.map((user) => (
            <article key={user.id} className='row row--between'>
              <div>
                <strong>{user.displayName}</strong>
                <div className='page__subtitle'>{user.email}</div>
              </div>
              <span className='badge'>{user.role.name}</span>
            </article>
          ))}
        </section>
      ) : null}

      {usersQuery.data?.length === 0 ? <EmptyState title='Очередь модерации пуста' /> : null}
    </main>
  );
};

