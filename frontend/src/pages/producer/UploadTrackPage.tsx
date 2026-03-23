import { TrackUploadForm } from '@/features/track/upload/ui/TrackUploadForm';

export const UploadTrackPage = () => {
  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Загрузка трека</h1>
        <p className='page__subtitle'>
          P0: upload preview + метаданные. ZIP и черновики помечены как P1/P2 в roadmap.
        </p>
      </header>

      <TrackUploadForm />
    </main>
  );
};
