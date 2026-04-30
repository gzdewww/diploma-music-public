import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface ShellUiState {
  isSidebarOpen: boolean;
  isQuickCartOpen: boolean;
  isGlobalSearchOpen: boolean;
  isNotificationsOpen: boolean;
  miniPlayerMode: 'expanded' | 'collapsed' | 'hidden' | 'fullscreen';
}

const initialState: ShellUiState = {
  isSidebarOpen: false,
  isQuickCartOpen: false,
  isGlobalSearchOpen: false,
  isNotificationsOpen: false,
  miniPlayerMode: 'expanded',
};

export const shellSlice = createSlice({
  name: 'shell',
  initialState,
  reducers: {
    openSidebar: (state) => {
      state.isSidebarOpen = true;
      state.isQuickCartOpen = false;
      state.isGlobalSearchOpen = false;
      state.isNotificationsOpen = false;
    },
    closeSidebar: (state) => {
      state.isSidebarOpen = false;
    },
    toggleSidebar: (state) => {
      const willOpen = !state.isSidebarOpen;
      state.isSidebarOpen = willOpen;

      if (willOpen) {
        state.isQuickCartOpen = false;
        state.isGlobalSearchOpen = false;
        state.isNotificationsOpen = false;
      }
    },
    toggleQuickCart: (state) => {
      state.isQuickCartOpen = !state.isQuickCartOpen;
      state.isGlobalSearchOpen = false;
      state.isNotificationsOpen = false;
      state.isSidebarOpen = false;
    },
    closeQuickCart: (state) => {
      state.isQuickCartOpen = false;
    },
    toggleGlobalSearch: (state) => {
      state.isGlobalSearchOpen = !state.isGlobalSearchOpen;
      state.isQuickCartOpen = false;
      state.isNotificationsOpen = false;
      state.isSidebarOpen = false;
    },
    closeGlobalSearch: (state) => {
      state.isGlobalSearchOpen = false;
    },
    toggleNotifications: (state) => {
      state.isNotificationsOpen = !state.isNotificationsOpen;
      state.isGlobalSearchOpen = false;
      state.isQuickCartOpen = false;
      state.isSidebarOpen = false;
    },
    closeNotifications: (state) => {
      state.isNotificationsOpen = false;
    },
    closeAllShellOverlays: (state) => {
      state.isSidebarOpen = false;
      state.isQuickCartOpen = false;
      state.isGlobalSearchOpen = false;
      state.isNotificationsOpen = false;
    },
    setMiniPlayerMode: (state, action: PayloadAction<ShellUiState['miniPlayerMode']>) => {
      state.miniPlayerMode = action.payload;
    },
    toggleMiniPlayerCollapsed: (state) => {
      state.miniPlayerMode = state.miniPlayerMode === 'collapsed' ? 'expanded' : 'collapsed';
    },
    hideMiniPlayer: (state) => {
      state.miniPlayerMode = 'hidden';
    },
    revealMiniPlayer: (state) => {
      if (state.miniPlayerMode === 'hidden') {
        state.miniPlayerMode = 'collapsed';
      }
    },
  },
});

export const {
  openSidebar,
  closeSidebar,
  toggleSidebar,
  toggleQuickCart,
  closeQuickCart,
  toggleGlobalSearch,
  closeGlobalSearch,
  toggleNotifications,
  closeNotifications,
  closeAllShellOverlays,
  setMiniPlayerMode,
  toggleMiniPlayerCollapsed,
  hideMiniPlayer,
  revealMiniPlayer,
} = shellSlice.actions;
