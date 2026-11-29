import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>
        <div className={styles.bottom}>
          <p>© {year} Danielle Oliveira. Todos os direitos reservados.</p>
          <p>
            Seu nome e telefone são usados somente para o seu agendamento.{' '}
            <Link to="/privacidade" className={styles.inline}>
              Política de privacidade
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
