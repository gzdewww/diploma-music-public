import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  closeAllShellOverlays,
  closeSidebar,
} from '@/widgets/app-shell/model/shell.slice';
import {
  selectIsGlobalSearchOpen,
  selectIsNotificationsOpen,
  selectIsQuickCartOpen,
  selectIsSidebarOpen,
} from '@/widgets/app-shell/model/shell.selectors';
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

  useEffect(() => {
    if (!isSidebarOpen) {
      return undefined;
    }

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch(closeSidebar());
      }
    };

    window.addEventListener('keydown', onEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onEscape);
      document.body.style.removeProperty('overflow');
    };
  }, [dispatch, isSidebarOpen]);

  return (
    <div className='app-layout'>
      <AppHeader />

      <div className='shell-grid'>
        <AppSidebar isOpen={isSidebarOpen} onClose={() => dispatch(closeSidebar())} />
        <main className='shell-main'>
          <Outlet />
        </main>
      </div>

      <MiniPlayer />

      <GlobalSearchOverlay
        isOpen={isGlobalSearchOpen}
        onClose={() => dispatch(closeAllShellOverlays())}
      />
      <QuickCartPanel
        isOpen={isQuickCartOpen}
        onClose={() => dispatch(closeAllShellOverlays())}
      />
      <NotificationsPanel
        isOpen={isNotificationsOpen}
        onClose={() => dispatch(closeAllShellOverlays())}
      />
    </div>
  );
};
