import type { RootState } from '@/app/providers/store/store';

export const selectSession = (state: RootState) => state.session;
export const selectSessionStatus = (state: RootState) => state.session.status;
export const selectSessionUser = (state: RootState) => state.session.user;
export const selectSessionRole = (state: RootState) => state.session.user?.role;
export const selectIsSessionResolved = (state: RootState) => state.session.status !== 'loading';
export const selectIsAuthenticated = (state: RootState) => state.session.status === 'authenticated';
