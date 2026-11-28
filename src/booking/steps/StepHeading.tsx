import { useEffect, useRef, type ReactNode } from 'react';
import styles from './steps.module.css';

/** Título do passo: recebe o foco ao aparecer, para leitores de tela anunciarem a mudança. */
export function StepHeading({ title, hint }: { title: string; hint?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div>
      <h3 ref={ref} tabIndex={-1} className={styles.stepTitle}>
        {title}
      </h3>
      {hint ? <p className={styles.stepHint}>{hint}</p> : null}
    </div>
  );
}
