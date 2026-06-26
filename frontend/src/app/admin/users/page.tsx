'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  balance: number;
  role: string;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    init();
  }, [router]);

  const init = async () => {
    try {
      const me = await api('/users/me');
      if (me?.role !== 'ADMIN') {
        router.push('/dashboard');
        return;
      }
      setAuthorized(true);
      await loadUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    const data = await api('/users');
    setUsers(data);
  };

  const handleToggleRole = async (user: User) => {
    if (!confirm(`Alterar papel de ${user.name} de "${user.role}" para "${user.role === 'ADMIN' ? 'CLIENT' : 'ADMIN'}"?`)) return;
    setError('');
    setTogglingId(user.id);
    try {
      await api(`/users/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: user.role === 'ADMIN' ? 'CLIENT' : 'ADMIN' }),
      });
      await loadUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) return <p>Carregando...</p>;
  if (!authorized) return null;

  return (
    <div className="row">
      <div className="col s12">
        <h4>Painel do administrador — Usuários</h4>
        <p className="grey-text">Gerenciamento de usuários e papéis.</p>
        {error && <div className="red-text">{error}</div>}
        {users.length === 0 ? (
          <p>Nenhum usuário encontrado.</p>
        ) : (
          <table className="highlight responsive-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Saldo</th>
                <th>Papel</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>R$ {u.balance.toFixed(2)}</td>
                  <td>
                    <button
                      className={`btn-small waves-effect waves-light ${u.role === 'ADMIN' ? 'red' : 'blue'}`}
                      onClick={() => handleToggleRole(u)}
                      disabled={togglingId === u.id}
                    >
                      {togglingId === u.id ? '...' : u.role}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="center-align" style={{ marginTop: '2rem' }}>
          <a href="/dashboard" className="btn-flat waves-effect">Voltar ao dashboard</a>
        </div>
      </div>
    </div>
  );
}
