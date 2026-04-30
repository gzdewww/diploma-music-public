import { Outlet, useMatches } from 'react-router-dom';
import { type CSSProperties, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { ensureMessagingBootstrap } from '@/entities/message/model/message.slice';
import { upsertNotification, setNotificationsTransportMode } from '@/entities/notification/model/notification.slice';
import type { AppNotification } from '@/entities/notification/model/notification.types';
import { selectPlayerCurrentTrack } from '@/entities/player/model/player.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { ensureSessionUserProfile } from '@/entities/user/model/userProfile.slice';
import { useCoverPalette } from '@/shared/lib/palette/useCoverPalette';
import { lockBodyScroll, unlockBodyScroll } from '@/shared/lib/dom/bodyScrollLock';
import { env } from '@/shared/config/env';
import { cn } from '@/shared/lib/cn';
import {
  closeAllShellOverlays,
  closeSidebar,
} from '@/widgets/app-shell/model/shell.slice';
import {
  selectIsGlobalSearchOpen,
  selectIsNotificationsOpen,
  selectIsQuickCartOpen,
  selectIsSidebarOpen,
  selectMiniPlayerMode,
} from '@/widgets/app-shell/model/shell.selectors';
import { AppHeader } from '@/widgets/app-shell/ui/AppHeader';
import { AppSidebar } from '@/widgets/app-shell/ui/AppSidebar';
import { GlobalSearchOverlay } from '@/widgets/app-shell/ui/GlobalSearchOverlay';
import { MiniPlayer } from '@/widgets/app-shell/ui/MiniPlayer';
import { NotificationsPanel } from '@/widgets/app-shell/ui/NotificationsPanel';
import { QuickCartPanel } from '@/widgets/app-shell/ui/QuickCartPanel';
import {
  DEFAULT_AMBIENT_PROFILE,
  isAmbientProfile,
  type AmbientProfile,
} from '@/widgets/ambient/model/ambient.types';
import { GlobalAmbientLayer } from '@/widgets/ambient/ui/GlobalAmbientLayer';

interface RouteAmbientHandle {
  ambientProfile?: AmbientProfile;
}

const resolveAmbientProfile = (matches: ReturnType<typeof useMatches>): AmbientProfile => {
  const matchedProfile = [...matches]
    .reverse()
    .map((match) => (match.handle as RouteAmbientHandle | undefined)?.ambientProfile)
    .find(isAmbientProfile);

  return matchedProfile ?? DEFAULT_AMBIENT_PROFILE;
};

export const AppShell = () => {
  const dispatch = useAppDispatch();
  const matches = useMatches();

  const isSidebarOpen = useAppSelector(selectIsSidebarOpen);
  const isQuickCartOpen = useAppSelector(selectIsQuickCartOpen);
  const isGlobalSearchOpen = useAppSelector(selectIsGlobalSearchOpen);
  const isNotificationsOpen = useAppSelector(selectIsNotificationsOpen);
  const miniPlayerMode = useAppSelector(selectMiniPlayerMode);
  const currentTrack = useAppSelector(selectPlayerCurrentTrack);
  const sessionUser = useAppSelector(selectSessionUser);

  const appPalette = useCoverPalette(currentTrack?.coverUrl);

  const ambientProfile = useMemo(() => resolveAmbientProfile(matches), [matches]);

  const miniPlayerVisibleHeight = useMemo(() => {
    if (!currentTrack) {
      return '0rem';
    }

    if (miniPlayerMode === 'hidden') {
      return '3.5rem';
    }

    if (miniPlayerMode === 'fullscreen') {
      return '0rem';
    }

    if (miniPlayerMode === 'collapsed') {
      return '5.25rem';
    }

    return '8.75rem';
  }, [currentTrack, miniPlayerMode]);

  const bottomUiGap = useMemo(() => {
    if (!currentTrack) {
      return '0rem';
    }

    if (miniPlayerMode === 'hidden') {
      return '0.375rem';
    }

    if (miniPlayerMode === 'fullscreen') {
      return '0rem';
    }

    if (miniPlayerMode === 'collapsed') {
      return '0.625rem';
    }

    return '0.875rem';
  }, [currentTrack, miniPlayerMode]);

  const appLayoutStyle = {
    ...appPalette.appStyleVars,
    '--mini-player-visible-height': miniPlayerVisibleHeight,
    '--bottom-ui-gap': bottomUiGap,
  } as CSSProperties;

  useEffect(() => {
    dispatch(closeAllShellOverlays());
  }, [dispatch, matches]);

  useEffect(() => {
    if (!sessionUser) {
      return;
    }

    dispatch(ensureSessionUserProfile(sessionUser));
    dispatch(
      ensureMessagingBootstrap({
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        role: sessionUser.role,
      }),
    );
  }, [dispatch, sessionUser]);

  useEffect(() => {
    if (!sessionUser) {
      dispatch(setNotificationsTransportMode('WEBSOCKET_OFFLINE'));
      return undefined;
    }

    const wsBase = env.apiBaseUrl.replace(/^http/, 'ws');
    const socket = new WebSocket(`${wsBase}/ws/notifications`);

    socket.onopen = () => {
      dispatch(setNotificationsTransportMode('WEBSOCKET_CONNECTED'));
    };

    socket.onclose = () => {
      dispatch(setNotificationsTransportMode('WEBSOCKET_OFFLINE'));
    };

    socket.onerror = () => {
      dispatch(setNotificationsTransportMode('WEBSOCKET_OFFLINE'));
    };

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as AppNotification;
        dispatch(upsertNotification({ ...payload, source: 'SERVER_PUSH' }));
      } catch {
        // ignore malformed events
      }
    };

    return () => {
      socket.close();
    };
  }, [dispatch, sessionUser]);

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
    lockBodyScroll();

    return () => {
      window.removeEventListener('keydown', onEscape);
      unlockBodyScroll();
    };
  }, [dispatch, isSidebarOpen]);

  useEffect(() => {
    if (miniPlayerMode !== 'fullscreen') {
      return undefined;
    }

    lockBodyScroll();

    return () => {
      unlockBodyScroll();
    };
  }, [miniPlayerMode]);

  return (
    <div
      className={cn('app-layout', `app-layout--mode-${ambientProfile}`)}
      style={appLayoutStyle}
      data-ambient-mode={ambientProfile}
      data-player-mode={miniPlayerMode}
    >
      <AppHeader />
      <GlobalAmbientLayer
        profile={ambientProfile}
        accentRgb={appPalette.accentRgb}
        softRgb={appPalette.softRgb}
      />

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
