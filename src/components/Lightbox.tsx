import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Photo } from '@/lib/images';
import styles from './Lightbox.module.css';

interface Props {
  photos: Photo[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}

/** Visualização individual: setas, Esc, deslize e foco preso no diálogo. */
export function Lightbox({ photos, index, onIndexChange, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const photo = photos[index];
  const count = photos.length;

  const go = (delta: number) => onIndexChange((index + delta + count) % count);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.body.classList.add('scroll-locked');
    dialogRef.current?.focus();
    return () => {
      document.body.classList.remove('scroll-locked');
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab' && dialogRef.current) {
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])'));
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, count, onClose]);

  if (!photo) return null;

  return createPortal(
    <div
      ref={dialogRef}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Foto ampliada"
      tabIndex={-1}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start === null || end === undefined || count < 2) return;
        if (Math.abs(end - start) > 50) go(end < start ? 1 : -1);
      }}
    >
      <button type="button" className={`${styles.btn} ${styles.close}`} onClick={onClose} aria-label="Fechar">
        <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>

      <figure className={styles.figure}>
        <img key={photo.key} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} className={styles.img} />
      </figure>

      {count > 1 && (
        <>
          <button type="button" className={`${styles.btn} ${styles.prev}`} onClick={() => go(-1)} aria-label="Foto anterior">
            <svg width="22" height="12" viewBox="0 0 16 10" fill="none" aria-hidden="true">
              <path d="M16 5H1M5 1L1 5l4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className={`${styles.btn} ${styles.next}`} onClick={() => go(1)} aria-label="Próxima foto">
            <svg width="22" height="12" viewBox="0 0 16 10" fill="none" aria-hidden="true">
              <path d="M0 5h15M11 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className={styles.count} aria-live="polite">
            {index + 1} / {count}
          </p>
        </>
      )}
    </div>,
    document.body,
  );
}
