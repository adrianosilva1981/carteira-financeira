'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!!token);

  useEffect(() => {
    if (!token) {
      setMessage('Token não fornecido.');
      setLoading(false);
      return;
    }
    api(`/auth/verify-email?token=${token}`, { method: 'GET' })
      .then((res) => setMessage(res.message || 'Email verificado!'))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="row">
      <div className="col s12 m6 offset-m3">
        <div className="card">
          <div className="card-content center-align">
            <span className="card-title">Verificação de email</span>
            {loading && <p>Verificando...</p>}
            {message && <p className="green-text">{message}</p>}
            {error && <p className="red-text">{error}</p>}
            <a href="/login" className="btn waves-effect waves-light" style={{ marginTop: '1rem' }}>Ir para login</a>
          </div>
        </div>
      </div>
    </div>
  );
}
