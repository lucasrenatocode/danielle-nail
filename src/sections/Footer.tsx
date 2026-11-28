import { Link } from 'react-router-dom';
import { CONTACT } from '@/lib/config';
import { whatsappLink } from '@/lib/whatsapp';
import { NAV_ITEMS } from './navItems';
import styles from './Footer.module.css';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <p className={styles.name}>Danielle Oliveira</p>
            <p className={styles.role}>Nail Designer · Unhas em gel</p>
          </div>

          <nav aria-label="Rodapé" className={styles.col}>
            <h2 className={styles.colTitle}>Navegação</h2>
            <ul>
              {NAV_ITEMS.map((i) => (
                <li key={i.id}>
                  <a href={i.id === 'inicio' ? '/' : `/#${i.id}`} className={styles.link}>
                    {i.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.col}>
            <h2 className={styles.colTitle}>Contato</h2>
            <ul>
              <li>
                <a className={styles.link} href={whatsappLink()} target="_blank" rel="noopener noreferrer">
                  WhatsApp {CONTACT.whatsappDisplay}
                </a>
              </li>
              <li>
                <a className={styles.link} href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer">
                  Instagram @{CONTACT.instagramHandle}
                </a>
              </li>
            </ul>
          </div>
        </div>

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
