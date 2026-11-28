import type { Service } from '@/types';
import { formatLongDate } from '@/lib/dates';
import { formatBRL, formatDuration } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

export interface BookingError {
  code: string;
  message: string;
}

interface Props {
  service: Service;
  date: string;
  time: string;
  name: string;
  phone: string;
  submitting: boolean;
  error: BookingError | null;
  onConfirm: () => void;
  onChangeTime: () => void;
  onChangeDate: () => void;
}

export function ReviewStep({ service, date, time, name, phone, submitting, error, onConfirm, onChangeTime, onChangeDate }: Props) {
  return (
    <section>
      <StepHeading title="Confira e confirme" hint="Revise os dados antes de registrar o agendamento." />
      <dl className={`${styles.summary} ${styles.content}`}>
        <div className={styles.summaryRow}>
          <dt>Procedimento</dt>
          <dd>
            {service.name}
            {service.duration_minutes ? ` · ${formatDuration(service.duration_minutes)}` : ''}
          </dd>
        </div>
        {service.application_price !== null && (
          <div className={styles.summaryRow}>
            <dt>Aplicação</dt>
            <dd>{formatBRL(service.application_price)}</dd>
          </div>
        )}
        <div className={styles.summaryRow}>
          <dt>Data</dt>
          <dd style={{ textTransform: 'capitalize' }}>{formatLongDate(date)}</dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>Horário</dt>
          <dd>{time}</dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>Nome</dt>
          <dd>{name.trim()}</dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>Telefone</dt>
          <dd>{phone}</dd>
        </div>
      </dl>

      <p className={styles.notice}>
        O valor é combinado com a Danielle; esta etapa registra o seu horário. Ela confirmará o agendamento com você.
      </p>

      {error && (
        <div className={styles.error} role="alert">
          <p>{error.message}</p>
          <div className={styles.actions} style={{ marginTop: 12 }}>
            {(error.code === 'slot_unavailable' || error.code === 'invalid_slot') && (
              <Button size="sm" variant="secondary" onClick={onChangeTime}>
                Escolher outro horário
              </Button>
            )}
            {(error.code === 'daily_limit' || error.code === 'duplicate_booking') && (
              <Button size="sm" variant="secondary" onClick={onChangeDate}>
                Escolher outra data
              </Button>
            )}
          </div>
        </div>
      )}

      <div className={`${styles.actions} ${styles.actionsEnd}`}>
        <Button onClick={onConfirm} loading={submitting}>
          {submitting ? 'Registrando' : 'Confirmar agendamento'}
        </Button>
      </div>
    </section>
  );
}
