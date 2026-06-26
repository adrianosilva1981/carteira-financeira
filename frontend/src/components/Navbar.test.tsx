import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Navbar from './Navbar';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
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

describe('Navbar', () => {
  const api = require('@/lib/api').api as jest.Mock;
  const useRouter = jest.requireMock('next/navigation').useRouter as jest.Mock;
  const usePathname = jest.requireMock('next/navigation').usePathname as jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    api.mockReset();
    useRouter.mockReset();
    usePathname.mockReturnValue('/');
  });

  it('should render login and register links when not authenticated', () => {
    render(<Navbar />);
    expect(screen.getAllByText('Entrar').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cadastrar').length).toBeGreaterThan(0);
  });

  it('should render dashboard and history when authenticated', async () => {
    localStorage.setItem('accessToken', 'token');
    api.mockResolvedValue({ role: 'CLIENT' });

    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Histórico').length).toBeGreaterThan(0);
    });
  });

  it('should render admin links when user role is ADMIN', async () => {
    api.mockResolvedValueOnce({ role: 'ADMIN' });

    localStorage.setItem('accessToken', 'token');
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getAllByText('Usuários').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Transações').length).toBeGreaterThan(0);
    });
  });

  it('should not render admin links when user role is CLIENT', async () => {
    api.mockResolvedValueOnce({ role: 'CLIENT' });

    localStorage.setItem('accessToken', 'token');
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.queryAllByText('Usuários').length).toBe(0);
      expect(screen.queryAllByText('Transações').length).toBe(0);
    });
  });

  it('should clear token and redirect on logout', async () => {
    const push = jest.fn();
    useRouter.mockReturnValue({ push });

    api.mockResolvedValue({ role: 'CLIENT' });

    localStorage.setItem('accessToken', 'token');
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getAllByText('Sair').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByText('Sair')[0]);

    await waitFor(() => {
      expect(localStorage.getItem('accessToken')).toBeNull();
      expect(push).toHaveBeenCalledWith('/');
    });
  });
});
