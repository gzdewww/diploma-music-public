import { EmptyState } from '@/shared/ui/states/EmptyState';

export const MyTracksPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Мои треки</h1>
        <p className='page__subtitle'>
          Contract proposal: endpoint `GET /producer/tracks` ещё не реализован в backend.
        </p>
      </header>

      <EmptyState
        title='Список продюсера пока пуст'
        description='Добавим после готовности backend endpoint для producer flow.'
      />
    </main>
  );
};
