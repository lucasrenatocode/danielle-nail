import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

interface Props {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: 'neutral' | 'error';
}

export function EmptyState({ title, children, action, tone = 'neutral' }: Props) {
  return (
    <div className={`${styles.wrap} ${tone === 'error' ? styles.error : ''}`} role={tone === 'error' ? 'alert' : undefined}>
      <svg className={styles.icon} width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="19" stroke="currentColor" strokeWidth="1" />
        <path d="M20 11c-3 4-5 7-5 10a5 5 0 0 0 10 0c0-3-2-6-5-10Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <h3 className={styles.title}>{title}</h3>
      {children ? <p className={styles.text}>{children}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
