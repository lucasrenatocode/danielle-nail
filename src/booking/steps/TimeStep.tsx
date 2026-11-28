import type { Service } from '@/types';
import { fetchAvailableSlots } from '@/services/bookingApi';
import { useAsync } from '@/hooks/useAsync';
import { formatLongDate } from '@/lib/dates';
import { friendlyBookingError } from '@/lib/errors';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

interface Props {
  service: Service;
  date: string;
  selected: string | null;
  onSelect: (time: string) => void;
  onChooseAnotherDate: () => void;
}

const PERIODS = [
  { id: 'morning', label: 'Manhã', test: (h: number) => h < 12 },
  { id: 'afternoon', label: 'Tarde', test: (h: number) => h >= 12 && h < 18 },
  { id: 'evening', label: 'Noite', test: (h: number) => h >= 18 },
] as const;

export function TimeStep({ service, date, selected, onSelect, onChooseAnotherDate }: Props) {
  const result = useAsync(() => fetchAvailableSlots(service.id, date), [service.id, date]);

  return (
    <section>
      <StepHeading title="Escolha o horário" hint={formatLongDate(date)} />
      <div className={styles.content}>
        {result.status === 'loading' && (
          <div className={styles.skeleton} role="status" aria-label="Carregando horários">
            <div className={styles.skeletonItem} style={{ height: 52 }} />
            <div className={styles.skeletonItem} style={{ height: 52 }} />
          </div>
        )}

        {result.status === 'error' && (
          <EmptyState
            tone="error"
            title="Não foi possível carregar os horários"
            action={
              <Button variant="secondary" size="sm" onClick={result.reload}>
                Tentar novamente
              </Button>
            }
          >
            {friendlyBookingError(result.error)}
          </EmptyState>
        )}

        {result.status === 'ok' && result.data.length === 0 && (
          <EmptyState
            title="Sem horários nesta data"
            action={
              <Button variant="secondary" size="sm" onClick={onChooseAnotherDate}>
                Escolher outra data
              </Button>
            }
          >
            Os horários deste dia foram preenchidos. Escolha outra data.
          </EmptyState>
        )}

        {result.status === 'ok' &&
          result.data.length > 0 &&
          PERIODS.map((p) => {
            const items = result.data.filter((t) => p.test(Number(t.slice(0, 2))));
            if (items.length === 0) return null;
            return (
              <div key={p.id} className={styles.period}>
                <p className={styles.periodLabel}>{p.label}</p>
                <div className={styles.timeGrid}>
                  {items.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`${styles.time} ${selected === t ? styles.timeSelected : ''}`}
                      aria-pressed={selected === t}
                      onClick={() => onSelect(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}
