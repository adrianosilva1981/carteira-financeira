import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from './page';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  api: jest.fn(),
}));

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
});

describe('LoginPage', () => {
  const api = require('@/lib/api').api as jest.Mock;
  const useRouter = jest.requireMock('next/navigation').useRouter as jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    api.mockReset();
    useRouter.mockReset();
  });

  it('should render login form fields', () => {
    useRouter.mockReturnValue({ push: jest.fn() });
    render(<LoginPage />);
    expect(screen.getByLabelText(/email/i)).toBeTruthy();
    expect(screen.getByLabelText(/senha/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /entrar/i })).toBeTruthy();
  });

  it('should display error on failed login', async () => {
    useRouter.mockReturnValue({ push: jest.fn() });
    api.mockRejectedValueOnce(new Error('Credenciais inválidas'));

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/senha/i), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /entrar/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciais inválidas')).toBeTruthy();
    });
  });

  it('should call api with credentials and handle success', async () => {
    const push = jest.fn();
    useRouter.mockReturnValue({ push });
    api.mockResolvedValueOnce({ accessToken: 'access-token' });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/senha/i), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /entrar/i }));

    await waitFor(() => {
      expect(api).toHaveBeenCalledWith('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'password' }),
      });
    });
  });

  it('should disable button while loading', async () => {
    useRouter.mockReturnValue({ push: jest.fn() });
    api.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ accessToken: 'token' }), 100);
        }),
    );

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/senha/i), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /entrar/i }));

    expect(screen.getByRole('button', { name: /entrando/i })).toBeDisabled();
  });
});
