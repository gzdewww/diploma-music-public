import { TrackUploadForm } from '@/features/track/upload/ui/TrackUploadForm';

export const UploadTrackPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Загрузка трека</h1>
        <p className='page__subtitle'>Добавьте аудио, метаданные и лицензии для публикации в каталоге.</p>
      </header>

      <TrackUploadForm />
    </main>
  );
};
