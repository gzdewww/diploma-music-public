import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/widgets/app-shell/ui/AppHeader';
import { MiniPlayer } from '@/widgets/app-shell/ui/MiniPlayer';

export const AppShell = () => {
  return (
    <>
      <AppHeader />
      <Outlet />
      <MiniPlayer />
    </>
  );
};
