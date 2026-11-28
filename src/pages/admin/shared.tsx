import type { AppointmentStatus } from '@/types';
import a from '@/admin/admin.module.css';

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
  completed: 'Concluído',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <span className={`${a.badge} ${a[`badge_${status}`]}`}>{STATUS_LABEL[status]}</span>;
}

/** Uma marca por vaga do dia: cheia = ocupada. */
export function Pips({ used, max }: { used: number; max: number }) {
  return (
    <span className={a.pips} role="img" aria-label={`${used} de ${max} vagas ocupadas`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`${a.pip} ${i < used ? a.pipOn : ''}`} />
      ))}
    </span>
  );
}

/** Hora atual no fuso do negócio, "HH:MM". */
export function nowTimeInBusinessZone(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
}
