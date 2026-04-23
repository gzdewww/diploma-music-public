import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { sessionSlice } from '@/entities/session/model/session.slice';
import { SignInForm } from './SignInForm';

const beginOAuthLoginMock = vi.fn();

vi.mock('@/shared/config/env', () => ({
  env: {
    useLocalData: false,
    apiBaseUrl: 'https://api.music.example',
  },
}));

vi.mock('@/entities/session/api/session.api', () => ({
  useLocalLoginMutation: () => [vi.fn(), { isLoading: false }],
  useLazyBeginOAuthLoginQuery: () => [beginOAuthLoginMock, { isFetching: false }],
}));

const createStore = () =>
  configureStore({
    reducer: {
      session: sessionSlice.reducer,
    },
  });

describe('SignInForm OAuth smoke-check', () => {
  it('builds absolute OAuth URL for env without dev-proxy before redirect', async () => {
    const assignMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...window.location,
        assign: assignMock,
      },
    });

    beginOAuthLoginMock.mockImplementation(() => ({
      unwrap: () => Promise.resolve('/api/auth/login/google/start'),
    }));

    render(
      <Provider store={createStore()}>
        <MemoryRouter>
          <SignInForm mode="login" />
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Войти через Google' }));

    await waitFor(() => {
      expect(beginOAuthLoginMock).toHaveBeenCalledWith('google');
      expect(assignMock).toHaveBeenCalledWith('https://api.music.example/api/auth/login/google/start');
    });
  });
});
