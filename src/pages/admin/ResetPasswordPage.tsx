import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/admin/AuthContext';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { TextField } from '@/components/ui/TextField';
import { updatePassword } from '@/services/authApi';
import styles from './Login.module.css';

const MIN_LENGTH = 10;

/** Destino do link de recuperação enviado por e-mail: o Supabase abre uma sessão temporária. */
export function ResetPasswordPage() {
  const { status, session } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Nova senha | Painel Danielle Oliveira';
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_LENGTH) {
      setError(`Use pelo menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('As senhas não conferem.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await updatePassword(password);
      navigate('/admin', { replace: true });
    } catch {
      setError('Não foi possível salvar a nova senha. Peça um novo link e tente de novo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>Nova senha</p>
        <p className={styles.role}>Painel administrativo</p>

        {status === 'loading' && (
          <div className={styles.loading}>
            <Spinner label="Verificando link" />
          </div>
        )}

        {status !== 'loading' && !session && (
          <div className={styles.form}>
            <p className={styles.help}>Este link é inválido ou expirou. Peça um novo na tela de login.</p>
            <Button to="/admin/login" variant="secondary">
              Ir para o login
            </Button>
          </div>
        )}

        {session && (
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <TextField
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              hint={`Mínimo de ${MIN_LENGTH} caracteres.`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextField
              label="Repita a nova senha"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {error ? (
              <p className={styles.error} role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" loading={busy} fullWidth>
              Salvar nova senha
            </Button>
          </form>
        )}

        <Link to="/" className={styles.back}>
          ← Voltar ao site
        </Link>
      </div>
    </div>
  );
}
