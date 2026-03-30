import { EmptyState } from '@/shared/ui/states/EmptyState';

export const MyTracksPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Мои треки</h1>
        <p className='page__subtitle'>Управляйте публикацией, лицензиями и состоянием ваших релизов.</p>
      </header>

      <EmptyState
        title='Треки пока не добавлены'
        description='Загрузите первый релиз и начните формировать свой каталог.'
      />
    </main>
  );
};
