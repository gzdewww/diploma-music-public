import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { closeAllShellOverlays, closeSidebar } from '@/widgets/app-shell/model/shell.slice';
import { selectIsGlobalSearchOpen, selectIsNotificationsOpen, selectIsQuickCartOpen, selectIsSidebarOpen } from '@/widgets/app-shell/model/shell.selectors';
import { AppHeader } from '@/widgets/app-shell/ui/AppHeader';
import { AppSidebar } from '@/widgets/app-shell/ui/AppSidebar';
import { GlobalSearchOverlay } from '@/widgets/app-shell/ui/GlobalSearchOverlay';
import { MiniPlayer } from '@/widgets/app-shell/ui/MiniPlayer';
import { NotificationsPanel } from '@/widgets/app-shell/ui/NotificationsPanel';
import { QuickCartPanel } from '@/widgets/app-shell/ui/QuickCartPanel';

export const AppShell = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const isSidebarOpen = useAppSelector(selectIsSidebarOpen);
  const isQuickCartOpen = useAppSelector(selectIsQuickCartOpen);
  const isGlobalSearchOpen = useAppSelector(selectIsGlobalSearchOpen);
  const isNotificationsOpen = useAppSelector(selectIsNotificationsOpen);

  useEffect(() => {
    dispatch(closeAllShellOverlays());
  }, [dispatch, location.pathname]);

  return (
    <div className='app-layout'>
      <AppHeader />
      <AppSidebar isOpen={isSidebarOpen} onClose={() => dispatch(closeSidebar())} />
      <Outlet />
      <MiniPlayer />

      <GlobalSearchOverlay isOpen={isGlobalSearchOpen} onClose={() => dispatch(closeAllShellOverlays())} />
      <QuickCartPanel isOpen={isQuickCartOpen} onClose={() => dispatch(closeAllShellOverlays())} />
      <NotificationsPanel isOpen={isNotificationsOpen} onClose={() => dispatch(closeAllShellOverlays())} />
    </div>
  );
};
