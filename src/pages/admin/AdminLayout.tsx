import { useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/admin/AuthContext';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import styles from './AdminLayout.module.css';

const LINKS = [
  { to: '/admin', label: 'Painel', end: true },
  { to: '/admin/agendamentos', label: 'Agendamentos', end: false },
  { to: '/admin/agenda', label: 'Agenda', end: false },
  { to: '/admin/servicos', label: 'Serviços', end: false },
];

/** Guarda de rota + casca do painel. Só renderiza o conteúdo para quem é administradora. */
export function AdminLayout() {
  const { status, logout } = useAuth();

  useEffect(() => {
    document.title = 'Painel | Danielle Oliveira';
  }, []);

  if (status === 'loading') {
    return (
      <div className={styles.center}>
        <Spinner label="Verificando acesso" />
      </div>
    );
  }
  if (status === 'anon') return <Navigate to="/admin/login" replace />;
  if (status === 'unconfigured') {
    return (
      <div className={styles.center}>
        <EmptyState title="Servidor não configurado">
          Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README) para usar o painel.
        </EmptyState>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className={styles.center}>
        <EmptyState
          tone="error"
          title="Não foi possível verificar o acesso"
          action={
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          }
        >
          Verifique a conexão e tente de novo.
        </EmptyState>
      </div>
    );
  }
  if (status === 'forbidden') {
    return (
      <div className={styles.center}>
        <EmptyState
          tone="error"
          title="Sem permissão de acesso"
          action={
            <Button variant="secondary" size="sm" onClick={() => void logout()}>
              Sair
            </Button>
          }
        >
          Esta conta não tem acesso ao painel administrativo.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Link to="/admin" className={styles.brand}>
            <span className={styles.brandName}>Danielle Oliveira</span>
            <span className={styles.brandRole}>Painel</span>
          </Link>
          <nav className={styles.nav} aria-label="Painel administrativo">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className={styles.tools}>
            <a href="/" className={styles.site} target="_blank" rel="noopener noreferrer">
              Ver site
            </a>
            <Button size="sm" variant="secondary" onClick={() => void logout()}>
              Sair
            </Button>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
