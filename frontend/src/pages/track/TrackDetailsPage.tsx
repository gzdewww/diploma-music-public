import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import {
  selectIsTrackFavorited,
  selectIsTrackLiked,
  selectTrackViewCount,
} from '@/entities/engagement/model/engagement.selectors';
import { registerTrackView, toggleFavorite, toggleLike } from '@/entities/engagement/model/engagement.slice';
import { selectHasExclusiveSaleForTrack } from '@/entities/order/model/order.selectors';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useGetCatalogTracksQuery, useGetTrackByIdQuery } from '@/entities/track/api/tracks.api';
import { useCoverPalette } from '@/shared/lib/palette/useCoverPalette';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';
import { resolveLicensePrice } from '@/widgets/track-product/model/licenseComparison';
import { CommentsSection } from '@/widgets/track-product/ui/CommentsSection';
import { LicenseComparison } from '@/widgets/track-product/ui/LicenseComparison';
import { MetadataSection } from '@/widgets/track-product/ui/MetadataSection';
import { ProducerCompactCard } from '@/widgets/track-product/ui/ProducerCompactCard';
import { ProductStateBanner } from '@/widgets/track-product/ui/ProductStateBanner';
import { PurchasePanel } from '@/widgets/track-product/ui/PurchasePanel';
import { RelatedTracksSection } from '@/widgets/track-product/ui/RelatedTracksSection';
import { StickySummaryBar } from '@/widgets/track-product/ui/StickySummaryBar';
import { TrackHero } from '@/widgets/track-product/ui/TrackHero';
import { PageAudioAmbient } from '@/widgets/ambient/ui/PageAudioAmbient';

const DESKTOP_MEDIA_QUERY = '(min-width: 64rem)';

export const TrackDetailsPage = () => {
  const params = useParams<{ trackId: string }>();
  const trackId = params.trackId ?? '';

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [selectedLicense, setSelectedLicense] = useState<LicenseType>('BASIC');
  const [isStickyVisible, setIsStickyVisible] = useState(false);

  const currentUser = useAppSelector(selectSessionUser);
  const liked = useAppSelector(selectIsTrackLiked(trackId));
  const favorited = useAppSelector(selectIsTrackFavorited(trackId));
  const views = useAppSelector(selectTrackViewCount(trackId));
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(trackId));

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
  } = usePlayerController();

  const track = trackQuery.data;

  const relatedTracks = useMemo(() => {
    return (relatedQuery.data?.items ?? []).filter((item) => item.id !== trackId).slice(0, 6);
  }, [relatedQuery.data?.items, trackId]);

  useEffect(() => {
    if (trackId) {
      dispatch(registerTrackView(trackId));
    }
  }, [dispatch, trackId]);

  useEffect(() => {
    const updateStickyVisibility = () => {
      const isDesktop = window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
      setIsStickyVisible(isDesktop && window.scrollY > window.innerHeight * 0.42);
    };

    updateStickyVisibility();
    window.addEventListener('scroll', updateStickyVisibility, { passive: true });
    window.addEventListener('resize', updateStickyVisibility);

    return () => {
      window.removeEventListener('scroll', updateStickyVisibility);
      window.removeEventListener('resize', updateStickyVisibility);
    };
  }, []);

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

  const isUnavailable = track.isArchived || isExclusiveSold;
  const selectedPrice = resolveLicensePrice(selectedLicense, track.prices);

  const isCurrentTrackPlaying =
    playerState.currentTrack?.id === track.id && playerState.status === 'playing';

  const likesCount = track.likes + (liked ? 1 : 0);
  const favoriteCount = favorited ? 1 : 0;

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

    dispatch(registerTrackView(track.id));
    void playTrack(track, [track, ...relatedTracks]);
  };

  return (
    <main className='page track-page immersive-page' style={palette.styleVars}>
      <PageAudioAmbient
        isPlaying={isCurrentTrackPlaying}
        accentRgb={palette.accentRgb}
        softRgb={palette.softRgb}
      />

      <ProductStateBanner
        isArchived={track.isArchived}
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
              viewsCount={views}
              favoriteCount={favoriteCount}
              liked={liked}
              favorited={favorited}
              isPlaying={isCurrentTrackPlaying}
              onTogglePlay={handleHeroTogglePlayback}
              onToggleLike={() => dispatch(toggleLike(track.id))}
              onToggleFavorite={() => dispatch(toggleFavorite(track.id))}
            />
          </section>

          <LicenseComparison
            prices={track.prices}
            selectedLicense={selectedLicense}
            onSelectLicense={setSelectedLicense}
          />

          <section className='track-context-grid'>
            <MetadataSection track={track} />
            <ProducerCompactCard producerDisplayName={track.producerDisplayName} />
          </section>

          {relatedTracks.length > 0 ? <RelatedTracksSection tracks={relatedTracks} /> : null}

          <CommentsSection />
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

      <StickySummaryBar
        visible={isStickyVisible}
        title={track.title}
        selectedLicense={selectedLicense}
        selectedPrice={selectedPrice}
        isUnavailable={isUnavailable || !currentUser}
        onBuyNow={handleBuyNow}
      />
    </main>
  );
};






