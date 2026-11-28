import type { BookingConfirmation } from '@/types';
import { formatLongDate } from '@/lib/dates';
import { buildBookingMessage, whatsappLink } from '@/lib/whatsapp';
import { Button } from '@/components/ui/Button';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

interface Props {
  confirmation: BookingConfirmation;
  name: string;
  onClose: () => void;
}

export function SuccessStep({ confirmation, name, onClose }: Props) {
  const message = buildBookingMessage({
    name,
    service: confirmation.service_name,
    date: confirmation.date,
    time: confirmation.start_time,
  });

  return (
    <section className={styles.success}>
      <div className={styles.check} aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
          <path d="M8 18l7 7 12-14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <StepHeading
        title="Horário reservado"
        hint="Seu agendamento foi registrado e aguarda a confirmação da Danielle."
      />

      <dl className={styles.summary}>
        <div className={styles.summaryRow}>
          <dt>Procedimento</dt>
          <dd>{confirmation.service_name}</dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>Data</dt>
          <dd style={{ textTransform: 'capitalize' }}>{formatLongDate(confirmation.date)}</dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>Horário</dt>
          <dd>{confirmation.start_time}</dd>
        </div>
      </dl>

      <div className={styles.successActions}>
        <Button href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" arrow>
          Enviar detalhes pelo WhatsApp
        </Button>
        <p className={styles.notice} style={{ marginTop: 0 }}>
          O WhatsApp abre com a mensagem pronta; o envio é feito por você. Se preferir, a Danielle também entra em
          contato.
        </p>
        <Button variant="text" onClick={onClose}>
          Fechar
        </Button>
      </div>
    </section>
  );
}
