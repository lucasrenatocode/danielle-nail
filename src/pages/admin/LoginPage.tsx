import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/admin/AuthContext';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { Spinner } from '@/components/ui/Spinner';
import { requestPasswordReset, signIn } from '@/services/authApi';
import styles from './Login.module.css';

type Mode = 'login' | 'forgot' | 'forgot-sent';

export function LoginPage() {
  const { status, logout } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Entrar | Painel Danielle Oliveira';
  }, []);

  useEffect(() => {
    if (status === 'admin') navigate('/admin', { replace: true });
  }, [status, navigate]);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Informe o e-mail e a senha.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
    } catch {
      // Mensagem única: não revela se o e-mail existe.
      setError('E-mail ou senha incorretos.');
    } finally {
      setBusy(false);
    }
  }

  async function onForgot(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError('Informe o e-mail da sua conta.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await requestPasswordReset(email.trim());
    } catch {
      /* resposta sempre igual, de propósito */
    }
    setBusy(false);
    setMode('forgot-sent');
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>Danielle Oliveira</p>
        <p className={styles.role}>Painel administrativo</p>

        {status === 'loading' && (
          <div className={styles.loading}>
            <Spinner label="Verificando" />
          </div>
        )}

        {status === 'unconfigured' && (
          <p className={styles.notice}>
            O servidor ainda não foi configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README).
          </p>
        )}

        {status === 'forbidden' && (
          <div className={styles.form}>
            <p className={styles.error} role="alert">
              Esta conta não tem acesso ao painel.
            </p>
            <Button variant="secondary" onClick={() => void logout()}>
              Sair e usar outra conta
            </Button>
          </div>
        )}

        {(status === 'anon' || status === 'error') && mode === 'login' && (
          <form className={styles.form} onSubmit={onLogin} noValidate>
            <TextField
              label="E-mail"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              label="Senha"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error ? (
              <p className={styles.error} role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" loading={busy} fullWidth>
              Entrar
            </Button>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setError('');
                setMode('forgot');
              }}
            >
              Esqueci minha senha
            </button>
          </form>
        )}

        {(status === 'anon' || status === 'error') && mode === 'forgot' && (
          <form className={styles.form} onSubmit={onForgot} noValidate>
            <p className={styles.help}>Informe o e-mail da conta. Se ele existir, enviaremos um link para criar uma nova senha.</p>
            <TextField label="E-mail" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            {error ? (
              <p className={styles.error} role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" loading={busy} fullWidth>
              Enviar link
            </Button>
            <button type="button" className={styles.linkBtn} onClick={() => setMode('login')}>
              Voltar ao login
            </button>
          </form>
        )}

        {mode === 'forgot-sent' && (
          <div className={styles.form}>
            <p className={styles.help} role="status">
              Se o e-mail informado tiver uma conta, você receberá um link para redefinir a senha. Confira também o spam.
            </p>
            <button type="button" className={styles.linkBtn} onClick={() => setMode('login')}>
              Voltar ao login
            </button>
          </div>
        )}

        <Link to="/" className={styles.back}>
          ← Voltar ao site
        </Link>
      </div>
    </div>
  );
}
