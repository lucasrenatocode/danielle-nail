import type { ReactNode } from 'react';
import styles from './SectionHeading.module.css';

interface Props {
  /** Opcional. As seções do site não usam rótulo acima do título. */
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  id?: string;
  tone?: 'dark' | 'light';
  align?: 'left' | 'center';
}

export function SectionHeading({ eyebrow, title, lead, id, tone = 'dark', align = 'left' }: Props) {
  const cls = [styles.wrap, tone === 'light' ? styles.light : '', align === 'center' ? styles.center : '']
    .filter(Boolean)
    .join(' ');
  return (
    <header className={cls}>
      {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
    </header>
  );
}
