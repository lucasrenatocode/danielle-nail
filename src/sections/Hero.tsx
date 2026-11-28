import { useBooking } from '@/booking/BookingContext';
import { Button } from '@/components/ui/Button';
import { getPhoto } from '@/lib/images';
import styles from './Hero.module.css';

/** Foto de destaque: unhas vinho com detalhe dourado — a paleta do site nasce dela. */
const photo = getPhoto('burgundy-gold');

export function Hero() {
  const { openBooking } = useBooking();
  return (
    <section id="inicio" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.grid}>
        <div className={styles.copy}>
          <p className={`${styles.signature} ${styles.rise}`} style={{ ['--d' as string]: '0ms' }}>
            Danielle Oliveira <span aria-hidden="true">·</span> Nail Designer
          </p>
          <h1 id="hero-title" className={`${styles.title} ${styles.rise}`} style={{ ['--d' as string]: '90ms' }}>
            Elevo sua <em>autoestima</em>
          </h1>
          <p className={`${styles.lead} ${styles.rise}`} style={{ ['--d' as string]: '200ms' }}>
            Unhas em gel feitas com atenção a cada detalhe: do formato ao acabamento, para um resultado elegante que combina com você.
          </p>
          <div className={`${styles.actions} ${styles.rise}`} style={{ ['--d' as string]: '300ms' }}>
            <Button arrow onClick={() => openBooking()}>
              Agendar horário
            </Button>
            <Button href="#servicos" variant="secondary">
              Conhecer os serviços
            </Button>
          </div>
        </div>

        <div className={styles.visual}>
          <div className={styles.frame}>
            <img
              className={styles.photo}
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
