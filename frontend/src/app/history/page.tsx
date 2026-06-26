'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function HistoryPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    loadHistory();
  }, [router]);

  const loadHistory = async () => {
    try {
      const data = await api('/transactions/history');
      setTransactions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReverse = async (id: string) => {
    if (!confirm('Deseja realmente reverter esta transação?')) return;
    try {
      await api(`/transactions/${id}/reverse`, { method: 'POST' });
      await loadHistory();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <p>Carregando...</p>;

  return (
    <div className="row">
      <div className="col s12">
        <h4>Histórico de transações</h4>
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
                  <td>{t.fromUser?.name || t.fromUser?.email || '-'}</td>
                  <td>{t.toUser?.name || t.toUser?.email || '-'}</td>
                  <td>{t.status}</td>
                  <td>
                    {t.status === 'COMPLETED' && (t.type === 'DEPOSIT' || t.type === 'TRANSFER') ? (
                      <button className="btn-small red waves-effect waves-light" onClick={() => handleReverse(t.id)}>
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
