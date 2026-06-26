import type { Metadata } from 'next';
import './globals.css';
import MaterializeInit from '@/components/MaterializeInit';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Carteira Financeira',
  description: 'Sistema de carteira digital',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <MaterializeInit />
        <Navbar />
        <main className="container" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
