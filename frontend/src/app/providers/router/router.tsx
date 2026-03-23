import { Navigate, createBrowserRouter } from 'react-router-dom';
import { RouteGuard } from '@/app/providers/router/RouteGuard';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ModerationPage } from '@/pages/admin/ModerationPage';
import { CartPage } from '@/pages/cart/CartPage';
import { CatalogPage } from '@/pages/catalog/CatalogPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { MyTracksPage } from '@/pages/producer/MyTracksPage';
import { UploadTrackPage } from '@/pages/producer/UploadTrackPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { TrackDetailsPage } from '@/pages/track/TrackDetailsPage';
import { AppShell } from '@/widgets/app-shell/ui/AppShell';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to='/catalog' replace /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'tracks/:trackId', element: <TrackDetailsPage /> },
      {
        element: <RouteGuard />,
        children: [
          { path: 'cart', element: <CartPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
      {
        element: <RouteGuard allowedRoles={['PRODUCER']} />,
        children: [
          { path: 'producer/upload', element: <UploadTrackPage /> },
          { path: 'producer/tracks', element: <MyTracksPage /> },
        ],
      },
      {
        element: <RouteGuard allowedRoles={['ADMIN', 'MODERATOR']} />,
        children: [{ path: 'admin/moderation', element: <ModerationPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
