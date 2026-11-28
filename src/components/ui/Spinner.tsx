import styles from './Spinner.module.css';

export function Spinner({ label = 'Carregando' }: { label?: string }) {
  return (
    <span className={styles.wrap} role="status">
      <span className={styles.ring} aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
