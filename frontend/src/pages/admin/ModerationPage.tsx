import { useGetUsersQuery } from '@/entities/user/api/users.api';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const ModerationPage = () => {
  const usersQuery = useGetUsersQuery();

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Модерация</h1>
        <p className='page__subtitle'>
          P0: admin/moderator контур и список пользователей. P1: жалобы/тикеты после появления endpoint.
        </p>
      </header>

      {usersQuery.isLoading ? <LoadingState /> : null}
      {usersQuery.isError ? <ErrorState message='Не удалось загрузить список пользователей.' /> : null}

      {usersQuery.data?.length ? (
        <div className='panel grid'>
          {usersQuery.data.map((user) => (
            <div key={user.id} className='row row--between'>
              <div>
                <strong>{user.displayName}</strong>
                <div className='page__subtitle'>{user.email}</div>
              </div>

              <span className='badge'>{user.role.name}</span>
            </div>
          ))}
        </div>
      ) : null}

      {usersQuery.data?.length === 0 ? (
        <EmptyState title='Пользователи не найдены' />
      ) : null}
    </main>
  );
};
