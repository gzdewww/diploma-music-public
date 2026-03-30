import { TrackUploadForm } from '@/features/track/upload/ui/TrackUploadForm';

export const StudioUploadPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Загрузка трека</h1>
        <p className='page__subtitle'>Загрузка превью, метаданных и лицензий трека.</p>
      </header>

      <TrackUploadForm />
    </main>
  );
};

