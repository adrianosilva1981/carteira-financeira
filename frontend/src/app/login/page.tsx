'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) router.push('/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (res.accessToken) {
        localStorage.setItem('accessToken', res.accessToken);
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="row">
      <div className="col s12 m6 offset-m3">
        <div className="card">
          <div className="card-content">
            <span className="card-title center-align">Entrar</span>
            {error && <div className="red-text center-align">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="input-field">
                <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <label htmlFor="email">Email</label>
              </div>
              <div className="input-field">
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <label htmlFor="password">Senha</label>
              </div>
              <button type="submit" className="btn waves-effect waves-light" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          </div>
          <div className="card-action center-align">
            <a href="/register">Não tem conta? Cadastre-se</a>
          </div>
        </div>
      </div>
    </div>
  );
}
