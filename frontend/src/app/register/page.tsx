'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirm) {
      setError('Senhas não conferem');
      return;
    }
    setLoading(true);
    try {
      const res = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      setSuccess(res.message || 'Cadastro criado. Verifique seu email.');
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
            <span className="card-title center-align">Criar conta</span>
            {error && <div className="red-text center-align">{error}</div>}
            {success && <div className="green-text center-align">{success}</div>}
            <form onSubmit={handleSubmit}>
              <div className="input-field">
                <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                <label htmlFor="name">Nome</label>
              </div>
              <div className="input-field">
                <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <label htmlFor="email">Email</label>
              </div>
              <div className="input-field">
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                <label htmlFor="password">Senha</label>
              </div>
              <div className="input-field">
                <input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} />
                <label htmlFor="confirm">Confirmar senha</label>
              </div>
              <button type="submit" className="btn waves-effect waves-light" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Criando...' : 'Cadastrar'}
              </button>
            </form>
          </div>
          <div className="card-action center-align">
            <a href="/login">Já tem conta? Entrar</a>
          </div>
        </div>
      </div>
    </div>
  );
}
