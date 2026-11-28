import type { ElementType, ReactNode } from 'react';
import styles from './Container.module.css';

interface Props {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}

export function Container({ as: Tag = 'div', children, className, narrow }: Props) {
  const cls = [styles.container, narrow ? styles.narrow : '', className ?? ''].filter(Boolean).join(' ');
  return <Tag className={cls}>{children}</Tag>;
}
