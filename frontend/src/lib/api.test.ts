import { API_URL, api } from './api';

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

describe('api', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('should attach Authorization header when token exists in localStorage', async () => {
    localStorage.setItem('accessToken', 'token-123');
    const mockData = { id: '1' };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: () => Promise.resolve(mockData),
    }) as any;

    await api('/test');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/test`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token-123',
        }),
      }),
    );
  });

  it('should not attach Authorization header when no token exists', async () => {
    const mockData = { id: '1' };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: () => Promise.resolve(mockData),
    }) as any;

    await api('/test');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/test`,
      expect.objectContaining({
        headers: expect.not.objectContaining({
          Authorization: expect.any(String),
        }),
      }),
    );
  });

  it('should clear token on 401 in browser env', async () => {
    localStorage.setItem('accessToken', 'token-123');

    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }) as any;

    await expect(api('/test')).rejects.toThrow('Unauthorized');
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  it('should throw on non-ok responses with parsed message', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 400,
      ok: false,
      json: () => Promise.resolve({ message: 'Bad request' }),
    }) as any;

    await expect(api('/test')).rejects.toThrow('Bad request');
  });

  it('should throw generic error when response json parsing fails', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 500,
      ok: false,
      json: () => Promise.reject(new Error('invalid json')),
    }) as any;

    await expect(api('/test')).rejects.toThrow('Erro');
  });

  it('should return null directly on 204', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 204,
      ok: true,
    }) as any;

    const result = await api('/test');

    expect(result).toBeNull();
  });

  it('should return json body on success', async () => {
    const data = { id: '1', name: 'Test' };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: () => Promise.resolve(data),
    }) as any;

    const result = await api('/test');

    expect(result).toEqual(data);
  });

  it('should include credentials option', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: () => Promise.resolve({}),
    }) as any;

    await api('/test');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/test`,
      expect.objectContaining({
        credentials: 'include',
      }),
    );
  });
});
