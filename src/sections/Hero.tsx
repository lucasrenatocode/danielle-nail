import { useBooking } from '@/booking/BookingContext';
import { Button } from '@/components/ui/Button';
import { getPhoto } from '@/lib/images';
import styles from './Hero.module.css';

/**
 * Foto de destaque: retrato da Danielle (arquivo `danielle.jpeg` dentro de `src/assets`,
 * em qualquer subpasta). Se o arquivo não existir, usa a foto de unhas vinho e dourado.
 */
const portraits = import.meta.glob('../assets/**/danielle.{jpeg,jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const portraitSrc = Object.values(portraits)[0];
const fallback = getPhoto('burgundy-gold');

const photo = portraitSrc
  ? { src: portraitSrc, alt: 'Danielle Oliveira, nail designer, de blazer branco', width: 672, height: 1536 }
  : { src: fallback.src, alt: fallback.alt, width: fallback.width, height: fallback.height };

function SparkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16z" fill="currentColor" />
    </svg>
  );
}

/**
 * Mobile: (nome no cabeçalho, centralizado) → título → texto → botões → foto emoldurada.
 * Desktop: texto à esquerda, foto emoldurada à direita.
 * A ordem visual muda só por CSS (grid areas); a ordem do DOM segue a leitura.
 */
export function Hero() {
  const { openBooking } = useBooking();
  return (
    <section id="inicio" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.grid}>
        <div className={styles.copy}>
          <div className={styles.heading}>
            <p className={`${styles.badge} ${styles.rise}`} style={{ ['--d' as string]: '0ms' }}>
              <SparkIcon />
              Nail Designer <span aria-hidden="true">·</span> Unhas em gel
            </p>
            <h1 id="hero-title" className={`${styles.title} ${styles.rise}`} style={{ ['--d' as string]: '80ms' }}>
              Elevo sua <em>autoestima</em>
            </h1>
          </div>

          <p className={`${styles.lead} ${styles.rise}`} style={{ ['--d' as string]: '160ms' }}>
            Atendimento personalizado, técnicas modernas e acabamentos impecáveis que valorizam a sua beleza — do banho de gel ao alongamento em gel.
          </p>

          <div className={`${styles.actions} ${styles.rise}`} style={{ ['--d' as string]: '240ms' }}>
            <Button arrow onClick={() => openBooking()}>
              Agendar horário
            </Button>
            <Button href="#servicos" variant="secondary">
              Conhecer os serviços
            </Button>
          </div>
        </div>

        <div className={`${styles.visual} ${styles.rise}`} style={{ ['--d' as string]: '200ms' }}>
          <div className={styles.frame}>
            <div className={styles.photoWrap}>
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
            <div className={styles.note}>
              <span className={styles.noteIcon}>
                <SparkIcon />
              </span>
              <span>
                <strong className={styles.noteTitle}>Agendamento online</strong>
                <span className={styles.noteText}>Escolha o dia e um horário livre</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}