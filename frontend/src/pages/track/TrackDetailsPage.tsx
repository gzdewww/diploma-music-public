import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import {
  useGetMyFavoritesQuery,
  useGetMyLikesQuery,
  useSetTrackFavoriteMutation,
  useSetTrackLikedMutation,
} from '@/entities/engagement/api/engagement.api';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useGetCatalogTracksQuery, useGetTrackByIdQuery } from '@/entities/track/api/tracks.api';
import { useCoverPalette } from '@/shared/lib/palette/useCoverPalette';
import { CoverViewerModal } from '@/shared/ui/cover-viewer/CoverViewerModal';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { clearTrackAmbient, setTrackAmbient } from '@/widgets/ambient/model/ambient.slice';
import { resolveLicensePrice } from '@/widgets/track-product/model/licenseComparison';
import { CommentsSection } from '@/widgets/track-product/ui/CommentsSection';
import { LicenseComparison } from '@/widgets/track-product/ui/LicenseComparison';
import { MetadataSection } from '@/widgets/track-product/ui/MetadataSection';
import { ProducerCompactCard } from '@/widgets/track-product/ui/ProducerCompactCard';
import { ProductStateBanner } from '@/widgets/track-product/ui/ProductStateBanner';
import { PurchasePanel } from '@/widgets/track-product/ui/PurchasePanel';
import { RelatedTracksSection } from '@/widgets/track-product/ui/RelatedTracksSection';
import { TrackHero } from '@/widgets/track-product/ui/TrackHero';
import { ReportIssueButton } from '@/features/report/create-report/ui/ReportIssueButton';

export const TrackDetailsPage = () => {
  const params = useParams<{ trackId: string }>();
  const trackId = params.trackId ?? '';

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [selectedLicense, setSelectedLicense] = useState<LicenseType>('BASIC');
  const [isCoverViewerOpen, setIsCoverViewerOpen] = useState(false);

  const currentUser = useAppSelector(selectSessionUser);
  const { data: likedTrackIds = [] } = useGetMyLikesQuery(undefined, { skip: !currentUser });
  const { data: favoriteTrackIds = [] } = useGetMyFavoritesQuery(undefined, { skip: !currentUser });
  const [setTrackLiked] = useSetTrackLikedMutation();
  const [setTrackFavorite] = useSetTrackFavoriteMutation();

  const trackQuery = useGetTrackByIdQuery(trackId, { skip: !trackId });
  const relatedQuery = useGetCatalogTracksQuery(
    { page: 1, pageSize: 12, sort: 'popular' },
    { skip: !trackId },
  );

  const palette = useCoverPalette(trackQuery.data?.coverUrl);

  const {
    state: playerState,
    playTrack,
    togglePlayback,
  } = usePlayerController({ enableLifecycle: false });

  const track = trackQuery.data;
  const isCurrentTrackPlaying =
    track != null &&
    playerState.currentTrack?.id === track.id &&
    playerState.status === 'playing';

  const relatedTracks = useMemo(() => {
    return (relatedQuery.data?.items ?? []).filter((item) => item.id !== trackId).slice(0, 6);
  }, [relatedQuery.data?.items, trackId]);

  useEffect(() => {
    if (!track) {
      dispatch(clearTrackAmbient());
      return undefined;
    }

    dispatch(
      setTrackAmbient({
        accentRgb: palette.accentRgb,
        softRgb: palette.softRgb,
        isPlaying: isCurrentTrackPlaying,
      }),
    );

    return () => {
      dispatch(clearTrackAmbient());
    };
  }, [dispatch, isCurrentTrackPlaying, palette.accentRgb, palette.softRgb, track]);

  if (!trackId) {
    return (
      <main className='page'>
        <ErrorState message='Некорректный идентификатор трека.' />
      </main>
    );
  }

  if (trackQuery.isLoading) {
    return (
      <main className='page'>
        <LoadingState />
      </main>
    );
  }

  if (trackQuery.isError || !track) {
    return (
      <main className='page'>
        <ErrorState message='Трек не найден или временно недоступен.' />
      </main>
    );
  }

  const isHiddenLifecycle = track.lifecycleStatus === 'HIDDEN' || track.lifecycleStatus === 'DRAFT';
  const isExclusiveSold = track.isExclusiveSold;
  const isUnavailable = track.isArchived || isExclusiveSold || isHiddenLifecycle;
  const selectedPrice = resolveLicensePrice(selectedLicense, track.prices);

  const liked = likedTrackIds.includes(track.id);
  const favorited = favoriteTrackIds.includes(track.id);
  const likesCount = track.likes;

  const addSelectedLicenseToCart = () => {
    dispatch(
      addCartItem({
        trackId: track.id,
        title: track.title,
        producerDisplayName: track.producerDisplayName,
        license: selectedLicense,
        price: selectedPrice,
      }),
    );
  };

  const handleBuyNow = () => {
    addSelectedLicenseToCart();
    navigate('/checkout');
  };

  const handleHeroTogglePlayback = () => {
    if (playerState.currentTrack?.id === track.id) {
      void togglePlayback();
      return;
    }

    void playTrack(track, [track, ...relatedTracks]);
  };

  return (
    <main className='page track-page immersive-page' style={palette.pageStyleVars}>
      <ProductStateBanner
        isArchived={track.isArchived}
        isHidden={isHiddenLifecycle}
        isExclusiveSold={isExclusiveSold}
        isUnavailable={isUnavailable}
        requiresBuyerAccess={!currentUser}
      />

      <section className='track-product-layout'>
        <div className='track-product-layout__main'>
          <section className='panel track-product-showcase'>
            <TrackHero
              track={track}
              likesCount={likesCount}
              liked={liked}
              favorited={favorited}
              isPlaying={isCurrentTrackPlaying}
              onTogglePlay={handleHeroTogglePlayback}
              onToggleLike={() => {
                if (currentUser) void setTrackLiked({ trackId: track.id, liked: !liked });
              }}
              onToggleFavorite={() => {
                if (currentUser) void setTrackFavorite({ trackId: track.id, favorite: !favorited });
              }}
              onOpenCover={() => setIsCoverViewerOpen(true)}
            />

            <div className='row track-scene__report-row'>
              <ReportIssueButton
                targetType='TRACK'
                targetId={track.id}
                targetLabel={`${track.title} — ${track.producerDisplayName}`}
                buttonLabel='Репорт по треку'
              />
            </div>
          </section>

          <LicenseComparison
            prices={track.prices}
            selectedLicense={selectedLicense}
            onSelectLicense={setSelectedLicense}
          />

          <section className='track-context-grid'>
            <MetadataSection track={track} />
            <ProducerCompactCard
              producerDisplayName={track.producerDisplayName}
              producerId={track.producerId}
            />
          </section>

          {relatedQuery.isLoading ? <LoadingState /> : null}
          {relatedQuery.isError ? <ErrorState message='Не удалось загрузить похожие треки.' /> : null}
          {!relatedQuery.isLoading && !relatedQuery.isError && relatedTracks.length > 0 ? (
            <RelatedTracksSection tracks={relatedTracks} />
          ) : null}

          <CommentsSection trackId={track.id} producerDisplayName={track.producerDisplayName} />
        </div>

        <aside className='track-product-layout__aside'>
          <PurchasePanel
            selectedLicense={selectedLicense}
            selectedPrice={selectedPrice}
            isUnavailable={isUnavailable || !currentUser}
            onAddToCart={addSelectedLicenseToCart}
            onBuyNow={handleBuyNow}
          />
        </aside>
      </section>

      <CoverViewerModal
        isOpen={isCoverViewerOpen}
        onClose={() => setIsCoverViewerOpen(false)}
        imageUrl={track.coverUrl}
        title={track.title}
        subtitle={track.producerDisplayName}
      />
    </main>
  );
};
