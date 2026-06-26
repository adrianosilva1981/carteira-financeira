'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [authenticated, setAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    setAuthenticated(!!token);
    if (!token) {
      setIsAdmin(false);
      return;
    }
    // Descobre o papel do usuário para exibir o link de admin.
    api('/users/me')
      .then((u) => setIsAdmin(u?.role === 'ADMIN'))
      .catch(() => setIsAdmin(false));
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // segue mesmo se falhar
    } finally {
      localStorage.removeItem('accessToken');
      setIsAdmin(false);
      router.push('/');
    }
  };

  return (
    <nav>
      <div className="nav-wrapper container">
        <a href="/" className="brand-logo">Carteira</a>
        <a href="#" data-target="mobile-menu" className="sidenav-trigger">
          <i className="small material-icons">menu</i>
        </a>
        <ul id="nav-mobile" className="right hide-on-med-and-down">
          {authenticated ? (
            <>
              <li><a href="/dashboard">Dashboard</a></li>
              <li><a href="/history">Histórico</a></li>
              {isAdmin && <li><a href="/admin/users">Usuários</a></li>}
              {isAdmin && <li><a href="/admin/transactions">Transações</a></li>}
              <li><a href="#" id="logout-btn" onClick={(e) => { e.preventDefault(); handleLogout(); }}>Sair</a></li>
            </>
          ) : (
            <>
              <li><a href="/login">Entrar</a></li>
              <li><a href="/register">Cadastrar</a></li>
            </>
          )}
        </ul>
        <ul id="mobile-menu" className="sidenav">
          {authenticated ? (
            <>
              <li><a href="/dashboard">Dashboard</a></li>
              <li><a href="/history">Histórico</a></li>
              {isAdmin && <li><a href="/admin/users">Usuários</a></li>}
              {isAdmin && <li><a href="/admin/transactions">Transações</a></li>}
              <li><a href="#" id="logout-btn-mobile" onClick={(e) => { e.preventDefault(); handleLogout(); }}>Sair</a></li>
            </>
          ) : (
            <>
              <li><a href="/login">Entrar</a></li>
              <li><a href="/register">Cadastrar</a></li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}
