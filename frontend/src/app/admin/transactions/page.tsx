'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

interface TxUser {
  id: string;
  name: string;
  email: string;
}

interface Transaction {
  id: string;
  type: string;
  status: string;
  amount: number;
  createdAt: string;
  fromUser?: TxUser | null;
  toUser?: TxUser | null;
}

export default function AdminTransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const init = async () => {
    try {
      const me = await api('/users/me');
      if (me?.role !== 'ADMIN') {
        // Usuário comum não pode acessar; volta para o dashboard.
        router.push('/dashboard');
        return;
      }
      setAuthorized(true);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAll = async () => {
    const data = await api('/transactions/all');
    setTransactions(data);
  };

  const handleReverse = async (id: string) => {
    if (!confirm('Deseja realmente reverter esta transação?')) return;
    setError('');
    try {
      await api(`/transactions/${id}/reverse`, { method: 'POST' });
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <p>Carregando...</p>;
  if (!authorized) return null;

  return (
    <div className="row">
      <div className="col s12">
        <h4>Painel do administrador — Transações</h4>
        <p className="grey-text">Todas as transações realizadas pelos clientes.</p>
        {error && <div className="red-text">{error}</div>}
        {transactions.length === 0 ? (
          <p>Nenhuma transação encontrada.</p>
        ) : (
          <table className="highlight responsive-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>De</th>
                <th>Para</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>{new Date(t.createdAt).toLocaleString('pt-BR')}</td>
                  <td>{t.type}</td>
                  <td>R$ {t.amount.toFixed(2)}</td>
                  <td>{t.fromUser ? `${t.fromUser.name} (${t.fromUser.email})` : '-'}</td>
                  <td>{t.toUser ? `${t.toUser.name} (${t.toUser.email})` : '-'}</td>
                  <td>{t.status}</td>
                  <td>
                    {t.status === 'COMPLETED' && (t.type === 'DEPOSIT' || t.type === 'TRANSFER') ? (
                      <button
                        className="btn-small red waves-effect waves-light"
                        onClick={() => handleReverse(t.id)}
                      >
                        Reverter
                      </button>
                    ) : (
                      <span className="grey-text">-</span>
                    )}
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
