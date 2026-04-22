import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RouteGuard } from '@/app/providers/router/RouteGuard';
import { sessionSlice } from '@/entities/session/model/session.slice';
import type { SessionState, SessionUser } from '@/entities/session/model/session.types';

const createSessionStore = (session?: Partial<SessionState>) => {
  const defaultSession: SessionState = {
    status: 'anonymous',
    user: null,
  };

  return configureStore({
    reducer: {
      session: sessionSlice.reducer,
    },
    preloadedState: {
      session: {
        ...defaultSession,
        ...session,
      },
    },
  });
};

const renderWithStore = (ui: ReactElement, session?: Partial<SessionState>) => {
  const store = createSessionStore(session);
  return render(<Provider store={store}>{ui}</Provider>);
};

const producerUser: SessionUser = {
  id: 'producer-1',
  email: 'producer@example.com',
  displayName: 'producer.one',
  role: 'PRODUCER',
  isVerified: true,
  tokenBalance: 250,
  avatarUrl: null,
};

const buyerUser: SessionUser = {
  id: 'buyer-1',
  email: 'buyer@example.com',
  displayName: 'buyer.one',
  role: 'BUYER',
  isVerified: false,
  tokenBalance: 420,
  avatarUrl: null,
};

describe('RouteGuard', () => {
  it('redirects anonymous session to /login', () => {
    renderWithStore(
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route path='/login' element={<div>Login screen</div>} />
          <Route element={<RouteGuard />}>
            <Route path='/checkout' element={<div>Checkout screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  it('redirects user with disallowed role to role landing route', () => {
    renderWithStore(
      <MemoryRouter initialEntries={['/studio']}>
        <Routes>
          <Route path='/home' element={<div>Home screen</div>} />
          <Route element={<RouteGuard allowedRoles={['PRODUCER']} />}>
            <Route path='/studio' element={<div>Studio screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
      {
        status: 'authenticated',
        user: buyerUser,
      },
    );

    expect(screen.getByText('Home screen')).toBeInTheDocument();
  });

  it('renders protected route for allowed role', () => {
    renderWithStore(
      <MemoryRouter initialEntries={['/studio']}>
        <Routes>
          <Route path='/home' element={<div>Home screen</div>} />
          <Route element={<RouteGuard allowedRoles={['PRODUCER']} />}>
            <Route path='/studio' element={<div>Studio screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
      {
        status: 'authenticated',
        user: producerUser,
      },
    );

    expect(screen.getByText('Studio screen')).toBeInTheDocument();
  });
});
