import type { RootState } from '@/app/providers/store/store';

export const selectShellState = (state: RootState) => state.shell;
export const selectIsSidebarOpen = (state: RootState) => state.shell.isSidebarOpen;
export const selectIsQuickCartOpen = (state: RootState) => state.shell.isQuickCartOpen;
export const selectIsGlobalSearchOpen = (state: RootState) => state.shell.isGlobalSearchOpen;
export const selectIsNotificationsOpen = (state: RootState) => state.shell.isNotificationsOpen;
export const selectMiniPlayerMode = (state: RootState) => state.shell.miniPlayerMode;
