'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { refreshMaterializeFields } from '@/components/MaterializeInit';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState<number>(0);
  const [depositAmount, setDepositAmount] = useState('');
  const [transferEmail, setTransferEmail] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    loadProfile();
  }, [router]);

  const loadProfile = async () => {
    try {
      const data = await api('/users/me');
      setUser(data);
      setBalance(data.balance);
    } catch (err: any) {
      if (err.message.includes('não verificado')) {
        router.push('/verify-email');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setActionLoading(true);
    try {
      const amount = parseFloat(depositAmount);
      const res = await api('/transactions/deposit', { method: 'POST', body: JSON.stringify({ amount }) });
      setBalance(res.balance);
      setMessage('Depósito realizado com sucesso!');
      setDepositAmount('');
      refreshMaterializeFields();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setActionLoading(true);
    try {
      const amount = parseFloat(transferAmount);
      const res = await api('/transactions/transfer', { method: 'POST', body: JSON.stringify({ toEmail: transferEmail, amount }) });
      setBalance(res.balance);
      setMessage('Transferência realizada com sucesso!');
      setTransferEmail('');
      setTransferAmount('');
      refreshMaterializeFields();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <p>Carregando...</p>;

  return (
    <div className="row">
      <div className="col s12">
        <h4>Olá, {user?.name}</h4>
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-content center-align">
            <span className="card-title">Saldo atual</span>
            <h2 style={{ color: '#4fc3f7', fontSize: '3rem' }}>
              R$ {balance.toFixed(2)}
            </h2>
          </div>
        </div>

        <div className="row">
          <div className="col s12 m6">
            <div className="card">
              <div className="card-content">
                <span className="card-title">Depositar</span>
                {message && <div className="green-text">{message}</div>}
                {error && <div className="red-text">{error}</div>}
                <form onSubmit={handleDeposit}>
                  <div className="input-field">
                    <input id="deposit" type="number" step="0.01" min="0.01" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required />
                    <label htmlFor="deposit">Valor (R$)</label>
                  </div>
                  <button type="submit" className="btn waves-effect waves-light" style={{ width: '100%' }} disabled={actionLoading}>
                    {actionLoading ? 'Processando...' : 'Depositar'}
                  </button>
                </form>
              </div>
            </div>
          </div>
          <div className="col s12 m6">
            <div className="card">
              <div className="card-content">
                <span className="card-title">Transferir</span>
                {message && <div className="green-text">{message}</div>}
                {error && <div className="red-text">{error}</div>}
                <form onSubmit={handleTransfer}>
                  <div className="input-field">
                    <input id="toEmail" type="email" value={transferEmail} onChange={(e) => setTransferEmail(e.target.value)} required />
                    <label htmlFor="toEmail">Email do destinatário</label>
                  </div>
                  <div className="input-field">
                    <input id="amount" type="number" step="0.01" min="0.01" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} required />
                    <label htmlFor="amount">Valor (R$)</label>
                  </div>
                  <button type="submit" className="btn waves-effect waves-light" style={{ width: '100%' }} disabled={actionLoading}>
                    {actionLoading ? 'Processando...' : 'Transferir'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <div className="center-align" style={{ marginTop: '2rem' }}>
          <a href="/history" className="btn-flat waves-effect">Ver histórico</a>
        </div>
      </div>
    </div>
  );
}
