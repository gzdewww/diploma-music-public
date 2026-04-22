import { useMemo } from 'react';
import { IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { Link, useParams } from 'react-router-dom';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { useCoverPalette } from '@/shared/lib/palette/useCoverPalette';
import { getProducerPath } from '@/shared/lib/marketplaceLinks';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';
import { PageAudioAmbient } from '@/widgets/ambient/ui/PageAudioAmbient';

export const AlbumPage = () => {
  const params = useParams<{ albumSlug: string }>();
  const albumName = decodeURIComponent(params.albumSlug ?? '').trim();

  const catalogQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 250, sort: 'popular' });
  const { state: playerState } = usePlayerController({ enableLifecycle: false });

  const tracks = useMemo(() => {
    const source = catalogQuery.data?.items ?? [];
    return source.filter((track) => (track.album ?? '').toLowerCase() === albumName.toLowerCase());
  }, [albumName, catalogQuery.data?.items]);

  const coverTrack = tracks[0];
  const palette = useCoverPalette(coverTrack?.coverUrl);

  const isAlbumPlaying =
    playerState.status === 'playing' &&
    Boolean(playerState.currentTrack) &&
    (playerState.currentTrack?.album ?? '').toLowerCase() === albumName.toLowerCase();

  if (catalogQuery.isLoading) {
    return (
      <main className='page'>
        <LoadingState />
      </main>
    );
  }

  if (catalogQuery.isError) {
    return (
      <main className='page'>
        <ErrorState message='Не удалось загрузить альбом.' />
      </main>
    );
  }

  if (!albumName || tracks.length === 0) {
    return (
      <main className='page'>
        <EmptyState
          title='Альбом не найден'
          description='Проверьте ссылку или откройте альбом через карточку трека.'
        />
      </main>
    );
  }

  const producerName = coverTrack?.producerDisplayName ?? 'Various Producers';

  return (
    <main className='page collection-page immersive-page' style={palette.pageStyleVars}>
      <PageAudioAmbient
        isPlaying={isAlbumPlaying}
        accentRgb={palette.accentRgb}
        softRgb={palette.softRgb}
      />

      <section className='panel collection-hero'>
        <div className='collection-hero__cover'>
          {coverTrack?.coverUrl ? (
            <img src={coverTrack.coverUrl} alt={`Обложка ${albumName}`} className='collection-hero__cover-image' />
          ) : (
            <span className='collection-hero__cover-fallback'>
              <FiMusic aria-hidden='true' />
            </span>
          )}
        </div>

        <div className='collection-hero__meta'>
          <small className='collection-hero__eyebrow'>Album</small>
          <h1 className='page__title'>{albumName}</h1>
          <p className='page__subtitle'>
            От{' '}
            <Link className='track-scene__link' to={getProducerPath(producerName)}>
              {producerName}
            </Link>
            {' '}• {tracks.length} треков
          </p>
        </div>
      </section>

      <section className='page-section'>
        <div className='page-section__header'>
          <h2 className='page-section__title'>Треки альбома</h2>
        </div>
        <TrackList tracks={tracks} viewMode='list' />
      </section>
    </main>
  );
};







