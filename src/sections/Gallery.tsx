import { useCallback, useState } from 'react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { PHOTOS, PHOTO_CATEGORIES, type PhotoCategory } from '@/lib/images';
import { Lightbox } from '@/components/Lightbox';
import styles from './Gallery.module.css';

type Filter = 'all' | PhotoCategory;

export function Gallery() {
  const [filter, setFilter] = useState<Filter>('all');
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const shown = filter === 'all' ? PHOTOS : PHOTOS.filter((p) => p.category === filter);
  const close = useCallback(() => setOpenIndex(null), []);

  return (
    <section id="galeria" className={styles.section} aria-labelledby="galeria-title">
      <Container>
        <div className={styles.head}>
          <SectionHeading
            id="galeria-title"
            title={
              <>
                Galeria de <em>unhas</em>
              </>
            }
            lead="Toque em uma foto para ver em tela cheia."
          />
          <div className={styles.filters} role="group" aria-label="Filtrar por categoria">
            {[{ id: 'all' as const, label: 'Todas' }, ...PHOTO_CATEGORIES].map((c) => (
              <button
                key={c.id}
                type="button"
                className={styles.filter}
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <ul className={styles.wall}>
          {shown.map((p, i) => (
            <li key={p.key} className={styles.item}>
              <button
                type="button"
                className={styles.tile}
                onClick={() => setOpenIndex(i)}
                aria-label={`Ampliar foto: ${p.alt}`}
              >
                <img
                  src={p.srcSm}
                  srcSet={`${p.srcSm} 640w, ${p.src} ${p.width}w`}
                  sizes="(min-width: 960px) 30vw, 50vw"
                  alt=""
                  width={p.width}
                  height={p.height}
                  loading="lazy"
                  decoding="async"
                  className={styles.img}
                />
              </button>
            </li>
          ))}
        </ul>
      </Container>

      {openIndex !== null && (
        <Lightbox photos={shown} index={openIndex} onIndexChange={setOpenIndex} onClose={close} />
      )}
    </section>
  );
}
