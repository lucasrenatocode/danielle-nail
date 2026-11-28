import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useBooking } from '@/booking/BookingContext';
import { Button } from '@/components/ui/Button';
import { NAV_ITEMS } from './navItems';
import styles from './Header.module.css';

export function Header() {
  const { openBooking } = useBooking();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Menu mobile: trava o fundo, fecha com Esc e ao passar para o layout de desktop.
  useEffect(() => {
    if (!menuOpen) return;
    document.body.classList.add('scroll-locked');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 960px)');
    const onMq = () => mq.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.body.classList.remove('scroll-locked');
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);
  const href = (id: string) => (id === 'inicio' && pathname !== '/' ? '/' : `/#${id}`);

  return (
    <header className={`${styles.header} ${scrolled || menuOpen ? styles.solid : ''}`}>
      <div className={styles.bar}>
        <Link to="/" className={styles.brand} onClick={close} aria-label="Danielle Oliveira, Nail Designer — início">
          <span className={styles.brandName}>Danielle Oliveira</span>
          <span className={styles.brandRole}>Nail Designer</span>
        </Link>

        <nav className={styles.nav} aria-label="Principal">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a href={href(item.id)} className={styles.link}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Button size="sm" className={styles.cta} onClick={() => openBooking()}>
            Agendar horário
          </Button>
          <button
            ref={toggleRef}
            type="button"
            className={styles.toggle}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="visually-hidden">{menuOpen ? 'Fechar menu' : 'Abrir menu'}</span>
            <span className={styles.burger} aria-hidden="true" data-open={menuOpen} />
          </button>
        </div>
      </div>

      <div id="menu-mobile" className={styles.sheet} data-open={menuOpen} hidden={!menuOpen}>
        <nav aria-label="Menu móvel">
          <ul className={styles.sheetList}>
            {NAV_ITEMS.map((item, i) => (
              <li key={item.id} style={{ ['--i' as string]: i }}>
                <a href={href(item.id)} className={styles.sheetLink} onClick={close}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Button
          fullWidth
          onClick={() => {
            close();
            openBooking();
          }}
        >
          Agendar horário
        </Button>
      </div>
    </header>
  );
}
