import { Navigate, createBrowserRouter } from 'react-router-dom';
import { RoleLandingRedirect } from '@/app/providers/router/RoleLandingRedirect';
import { RouteGuard } from '@/app/providers/router/RouteGuard';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AlbumPage } from '@/pages/album/AlbumPage';
import { CartPage } from '@/pages/cart/CartPage';
import { CatalogPage } from '@/pages/catalog/CatalogPage';
import { CheckoutPage } from '@/pages/checkout/CheckoutPage';
import { HomeDiscoveryPage } from '@/pages/home/HomeDiscoveryPage';
import { MessagesPage } from '@/pages/messages/MessagesPage';
import { ModerationDashboardPage } from '@/pages/admin/ModerationDashboardPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { PlaylistPage } from '@/pages/playlist/PlaylistPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { ProducersPage } from '@/pages/producers/ProducersPage';
import { StudioBalancePage } from '@/pages/studio/StudioBalancePage';
import { StudioDashboardPage } from '@/pages/studio/StudioDashboardPage';
import { StudioTracksPage } from '@/pages/studio/StudioTracksPage';
import { StudioTransactionsPage } from '@/pages/studio/StudioTransactionsPage';
import { StudioUploadPage } from '@/pages/studio/StudioUploadPage';
import { TrackDetailsPage } from '@/pages/track/TrackDetailsPage';
import { AppShell } from '@/widgets/app-shell/ui/AppShell';
import type { AmbientProfile } from '@/widgets/ambient/model/ambient.types';


const withAmbientHandle = (ambientProfile: AmbientProfile) => ({
  handle: { ambientProfile },
});

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <RoleLandingRedirect /> },
      { path: 'home', element: <HomeDiscoveryPage />, ...withAmbientHandle('kinetic') },
      { path: 'catalog', element: <CatalogPage />, ...withAmbientHandle('kinetic') },
      { path: 'producers', element: <ProducersPage />, ...withAmbientHandle('kinetic') },
      { path: 'tracks/:trackId', element: <TrackDetailsPage />, ...withAmbientHandle('audioReactive') },
      { path: 'albums/:albumSlug', element: <AlbumPage /> },
      { path: 'playlists/:playlistSlug', element: <PlaylistPage /> },

      { path: 'profile/public', element: <ProfilePage /> },
      { path: 'profile/public/:profileId', element: <ProfilePage /> },
      { path: 'profile/producer', element: <ProfilePage /> },
      { path: 'profile/producer/:profileId', element: <ProfilePage /> },

      {
        element: <RouteGuard />,
        children: [
          { path: 'cart', element: <CartPage /> },
          { path: 'checkout', element: <CheckoutPage />, ...withAmbientHandle('minimal') },
          { path: 'messages', element: <MessagesPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'profile/cabinet', element: <Navigate to='/profile' replace /> },
        ],
      },
      {
        element: <RouteGuard allowedRoles={['PRODUCER']} />,
        ...withAmbientHandle('minimal'),
        children: [
          { path: 'studio', element: <StudioDashboardPage /> },
          { path: 'studio/tracks', element: <StudioTracksPage /> },
          { path: 'studio/upload', element: <StudioUploadPage /> },
          { path: 'studio/transactions', element: <StudioTransactionsPage /> },
          { path: 'studio/balance', element: <StudioBalancePage /> },
        ],
      },
      {
        element: <RouteGuard allowedRoles={['ADMIN', 'MODERATOR']} />,
        children: [{ path: 'moderation', element: <ModerationDashboardPage /> }],
      },
      {
        element: <RouteGuard allowedRoles={['ADMIN']} />,
        ...withAmbientHandle('minimal'),
        children: [{ path: 'admin/overview', element: <AdminOverviewPage /> }],
      },
      { path: 'producer/upload', element: <Navigate to='/studio/upload' replace /> },
      { path: 'producer/tracks', element: <Navigate to='/studio/tracks' replace /> },
      { path: 'admin/moderation', element: <Navigate to='/moderation' replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
