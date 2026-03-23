import { useParams } from 'react-router-dom';
import { useGetTrackByIdQuery } from '@/entities/track/api/tracks.api';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

export const TrackDetailsPage = () => {
  const params = useParams<{ trackId: string }>();
  const trackId = params.trackId ?? '';
  const trackQuery = useGetTrackByIdQuery(trackId, { skip: !trackId });

  if (trackQuery.isLoading) {
    return (
      <main className='page'>
        <LoadingState />
      </main>
    );
  }

  if (trackQuery.isError || !trackQuery.data) {
    return (
      <main className='page'>
        <ErrorState message='Трек не найден или временно недоступен.' />
      </main>
    );
  }

  const track = trackQuery.data;

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>{track.title}</h1>
        <p className='page__subtitle'>
          Автор: {track.producerDisplayName} | {track.bpm} BPM | {track.key}
        </p>
      </header>

      <section className='panel grid'>
        <div>
          <strong>Жанры:</strong> {track.genres.join(', ')}
        </div>

        <div>
          <strong>Теги:</strong> {track.tags.join(', ')}
        </div>

        <div className='row' style={{ flexWrap: 'wrap' }}>
          <AddToCartButton track={track} license='BASIC' />
          <AddToCartButton track={track} license='PREMIUM' />
          <AddToCartButton track={track} license='EXCLUSIVE' />
        </div>
      </section>
    </main>
  );
};
