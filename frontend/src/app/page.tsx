import Link from 'next/link';

export default function Home() {
  return (
    <div className="row" style={{ marginTop: '4rem' }}>
      <div className="col s12 center-align">
        <h1 style={{ color: '#4fc3f7' }}>Carteira Financeira</h1>
        <p className="flow-text" style={{ color: '#b0b0b0' }}>
          Gerencie seu dinheiro com simplicidade e segurança.
        </p>
        <div className="row" style={{ marginTop: '3rem' }}>
          <div className="col s6">
            <div className="card">
              <div className="card-content">
                <span className="card-title">Depositar</span>
                <p>Adicione saldo à sua carteira de forma rápida.</p>
              </div>
              <div className="card-action">
                <Link href="/register" className="btn waves-effect waves-light">Começar agora</Link>
              </div>
            </div>
          </div>
          <div className="col s6">
            <div className="card">
              <div className="card-content">
                <span className="card-title">Transferir</span>
                <p>Envie dinheiro para outros usuários instantaneamente.</p>
              </div>
              <div className="card-action">
                <Link href="/login" className="btn waves-effect waves-light">Entrar</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
