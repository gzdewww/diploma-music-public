import { describe, expect, it } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { shellSlice } from '@/widgets/app-shell/model/shell.slice';

describe('shell overlay toggles', () => {
  it('keeps overlays mutually exclusive', () => {
    const store = configureStore({
      reducer: {
        shell: shellSlice.reducer,
      },
    });

    store.dispatch(shellSlice.actions.toggleSidebar());
    expect(store.getState().shell.isSidebarOpen).toBe(true);

    store.dispatch(shellSlice.actions.toggleGlobalSearch());
    expect(store.getState().shell.isGlobalSearchOpen).toBe(true);
    expect(store.getState().shell.isSidebarOpen).toBe(false);

    store.dispatch(shellSlice.actions.toggleQuickCart());
    expect(store.getState().shell.isQuickCartOpen).toBe(true);
    expect(store.getState().shell.isGlobalSearchOpen).toBe(false);

    store.dispatch(shellSlice.actions.toggleNotifications());
    expect(store.getState().shell.isNotificationsOpen).toBe(true);
    expect(store.getState().shell.isQuickCartOpen).toBe(false);
  });
});
