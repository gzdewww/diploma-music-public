import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignUpForm } from './SignUpForm';

const registerMock = vi.fn();
const navigateMock = vi.fn();

vi.mock('@/entities/session/api/session.api', () => ({
  useRegisterMutation: () => [registerMock, { isLoading: false }],
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('SignUpForm', () => {
  beforeEach(() => {
    registerMock.mockReset();
    navigateMock.mockReset();
  });

  it('shows validation errors for mismatched passwords and unchecked agreement', async () => {
    render(
      <MemoryRouter>
        <SignUpForm />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Имя профиля'), { target: { value: 'neo' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad-email' } });
    fireEvent.change(screen.getAllByPlaceholderText('••••••••')[0], { target: { value: 'Password1' } });
    fireEvent.change(screen.getAllByPlaceholderText('••••••••')[1], { target: { value: 'Password2' } });

    fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    await waitFor(() => {
      expect(screen.getByText('Нужен корректный email')).toBeInTheDocument();
      expect(screen.getByText('Пароли должны совпадать')).toBeInTheDocument();
      expect(screen.getByText('Нужно согласиться с условиями')).toBeInTheDocument();
    });

    expect(registerMock).not.toHaveBeenCalled();
  });

  it('submits registration and redirects to /login with success state', async () => {
    registerMock.mockImplementation(() => ({
      unwrap: () => Promise.resolve(undefined),
    }));

    render(
      <MemoryRouter>
        <SignUpForm />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Имя профиля'), { target: { value: 'neo_beats' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'neo@mail.com' } });
    fireEvent.change(screen.getAllByPlaceholderText('••••••••')[0], { target: { value: 'Password1' } });
    fireEvent.change(screen.getAllByPlaceholderText('••••••••')[1], { target: { value: 'Password1' } });
    fireEvent.click(screen.getByRole('checkbox'));

    fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        displayName: 'neo_beats',
        email: 'neo@mail.com',
        password: 'Password1',
      });

      expect(navigateMock).toHaveBeenCalledWith('/login', {
        replace: true,
        state: { registrationSuccess: true, email: 'neo@mail.com' },
      });
    });
  });
});
