import { useCallback, useState, type KeyboardEvent } from 'react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Lightbox } from '@/components/Lightbox';
import { useSnapCarousel } from '@/hooks/useSnapCarousel';
import { PHOTOS } from '@/lib/images';
import styles from './Gallery.module.css';

function Arrow({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={direction === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Carrossel: uma foto em destaque por vez, deslizando para o lado. Toque na foto para ampliar. */
export function Gallery() {
  const count = PHOTOS.length;
  const { trackRef, active, goTo } = useSnapCarousel(count);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const closeLightbox = useCallback(() => {
    if (openIndex !== null) goTo(openIndex, 'auto');
    setOpenIndex(null);
  }, [openIndex, goTo]);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(active - 1);
    }
  };

  return (
    <section id="galeria" className={styles.section} aria-labelledby="galeria-title">
      <Container>
        <SectionHeading
          id="galeria-title"
          title={
            <>
              Galeria de <em>unhas</em>
            </>
          }
          lead="Deslize para o lado para ver os trabalhos. Toque em uma foto para ampliar."
        />
      </Container>

      <div className={styles.carousel} role="region" aria-roledescription="carousel" aria-label="Galeria de unhas">
        <div className={styles.viewport}>
          <ul
            ref={trackRef}
            className={styles.track}
            tabIndex={0}
            onKeyDown={onKeyDown}
            aria-label="Fotos. Use as setas do teclado para navegar."
          >
            {PHOTOS.map((p, i) => (
              <li
                key={p.key}
                className={styles.slide}
                data-active={i === active}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} de ${count}`}
              >
                <button
                  type="button"
                  className={styles.frame}
                  style={{ aspectRatio: `${p.width} / ${p.height}` }}
                  onClick={() => (i === active ? setOpenIndex(i) : goTo(i))}
                  aria-label={i === active ? `Ampliar foto: ${p.alt}` : `Ver foto ${i + 1} de ${count}`}
                >
                  <img
                    src={p.srcSm}
                    srcSet={`${p.srcSm} 640w, ${p.src} ${p.width}w`}
                    sizes="(min-width: 640px) 448px, 80vw"
                    alt=""
                    width={p.width}
                    height={p.height}
                    loading={i < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                    className={styles.img}
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => goTo(active - 1)}
            disabled={active === 0}
            aria-label="Foto anterior"
          >
            <Arrow direction="prev" />
          </button>
          <div className={styles.progress}>
            <p className={styles.counter} aria-live="polite">
              {pad(active + 1)} <span aria-hidden="true">/</span>
              <span className="visually-hidden"> de </span> {pad(count)}
            </p>
            <span className={styles.bar} aria-hidden="true">
              <span className={styles.barFill} style={{ transform: `scaleX(${(active + 1) / count})` }} />
            </span>
          </div>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => goTo(active + 1)}
            disabled={active === count - 1}
            aria-label="Próxima foto"
          >
            <Arrow direction="next" />
          </button>
        </div>
      </div>

      {openIndex !== null && (
        <Lightbox photos={PHOTOS} index={openIndex} onIndexChange={setOpenIndex} onClose={closeLightbox} />
      )}
    </section>
  );
}
