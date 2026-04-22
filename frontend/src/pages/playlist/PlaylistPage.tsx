import { useMemo } from 'react';
import { IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { useParams } from 'react-router-dom';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { useCoverPalette } from '@/shared/lib/palette/useCoverPalette';
import { resolvePlaylistTitle } from '@/shared/lib/marketplaceLinks';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { TrackList } from '@/widgets/track-list/ui/TrackList';
import { PageAudioAmbient } from '@/widgets/ambient/ui/PageAudioAmbient';

export const PlaylistPage = () => {
  const params = useParams<{ playlistSlug: string }>();
  const playlistSlug = decodeURIComponent(params.playlistSlug ?? '').trim().toLowerCase();

  const catalogQuery = useGetCatalogTracksQuery({ page: 1, pageSize: 250, sort: 'popular' });
  const { state: playerState } = usePlayerController({ enableLifecycle: false });

  const tracks = useMemo(() => {
    const source = catalogQuery.data?.items ?? [];
    return source.filter((track) => track.tags.some((tag) => tag.toLowerCase() === playlistSlug));
  }, [catalogQuery.data?.items, playlistSlug]);

  const coverTrack = tracks[0];
  const palette = useCoverPalette(coverTrack?.coverUrl);

  const isPlaylistPlaying =
    playerState.status === 'playing' &&
    Boolean(playerState.currentTrack) &&
    Boolean(playerState.currentTrack?.tags.some((tag) => tag.toLowerCase() === playlistSlug));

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
        <ErrorState message='Не удалось загрузить плейлист.' />
      </main>
    );
  }

  if (!playlistSlug || tracks.length === 0) {
    return (
      <main className='page'>
        <EmptyState
          title='Плейлист не найден'
          description='Проверьте ссылку или откройте плейлист из тегов трека.'
        />
      </main>
    );
  }

  return (
    <main className='page collection-page immersive-page' style={palette.pageStyleVars}>
      <PageAudioAmbient
        isPlaying={isPlaylistPlaying}
        accentRgb={palette.accentRgb}
        softRgb={palette.softRgb}
      />

      <section className='panel collection-hero'>
        <div className='collection-hero__cover'>
          {coverTrack?.coverUrl ? (
            <img src={coverTrack.coverUrl} alt={`Обложка ${playlistSlug}`} className='collection-hero__cover-image' />
          ) : (
            <span className='collection-hero__cover-fallback'>
              <FiMusic aria-hidden='true' />
            </span>
          )}
        </div>

        <div className='collection-hero__meta'>
          <small className='collection-hero__eyebrow'>Playlist</small>
          <h1 className='page__title'>{resolvePlaylistTitle(playlistSlug)}</h1>
          <p className='page__subtitle'>
            {tracks.length} треков • curated mood set
          </p>
        </div>
      </section>

      <section className='page-section'>
        <div className='page-section__header'>
          <h2 className='page-section__title'>Треки плейлиста</h2>
        </div>
        <TrackList tracks={tracks} viewMode='list' />
      </section>
    </main>
  );
};








