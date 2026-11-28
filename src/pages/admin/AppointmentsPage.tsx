import { useEffect, useState } from 'react';
import a from '@/admin/admin.module.css';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { addDays, formatShortDate, formatTime, todayInBusinessZone, weekdayShort } from '@/lib/dates';
import { friendlyAdminError } from '@/lib/errors';
import { formatStoredPhone } from '@/lib/format';
import { whatsappLinkForCustomer } from '@/lib/whatsapp';
import {
  fetchAdminSlots,
  listAppointments,
  rescheduleAppointment,
  setAppointmentStatus,
} from '@/services/adminApi';
import type { Appointment, AppointmentStatus } from '@/types';
import { StatusBadge } from './shared';
import styles from './Appointments.module.css';

type Period = 'upcoming' | 'past' | 'all';

export function AppointmentsPage() {
  const today = todayInBusinessZone();
  const [period, setPeriod] = useState<Period>('upcoming');
  const [status, setStatus] = useState<AppointmentStatus | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reschedule, setReschedule] = useState<Appointment | null>(null);

  const list = useAsync(
    () =>
      listAppointments({
        status,
        order: period === 'upcoming' ? 'asc' : 'desc',
        from: period === 'upcoming' ? today : undefined,
        to: period === 'past' ? addDays(today, -1) : undefined,
      }),
    [period, status, today],
  );

  async function change(id: string, next: AppointmentStatus) {
    setBusyId(id);
    setError('');
    try {
      await setAppointmentStatus(id, next);
      setConfirmCancel(null);
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.title}>Agendamentos</h1>
          <p className={a.sub}>Confirme, reagende ou cancele as reservas das clientes.</p>
        </div>
      </div>

      <div className={styles.filters}>
        <label className={a.field}>
          <span className={a.label}>Período</span>
          <select className={a.control} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            <option value="upcoming">Hoje e próximos dias</option>
            <option value="past">Histórico (dias anteriores)</option>
            <option value="all">Todos</option>
          </select>
        </label>
        <label className={a.field}>
          <span className={a.label}>Situação</span>
          <select className={a.control} value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus | 'all')}>
            <option value="all">Todas</option>
            <option value="pending">Pendentes</option>
            <option value="confirmed">Confirmados</option>
            <option value="completed">Concluídos</option>
            <option value="cancelled">Cancelados</option>
          </select>
        </label>
      </div>

      {error && (
        <div className={`${a.banner} ${a.bannerError}`} role="alert">
          {error}
        </div>
      )}

      {list.status === 'loading' && (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <Spinner label="Carregando agendamentos" />
        </div>
      )}
      {list.status === 'error' && (
        <div className={`${a.banner} ${a.bannerError}`} role="alert">
          {friendlyAdminError(list.error)}
        </div>
      )}

      {list.status === 'ok' && list.data.length === 0 && <p className={a.empty}>Nenhum agendamento encontrado com estes filtros.</p>}

      {list.status === 'ok' && list.data.length > 0 && (
        <ul className={a.rows}>
          {list.data.map((x) => {
            const busy = busyId === x.id;
            const open = x.status === 'pending' || x.status === 'confirmed';
            const canComplete = x.status === 'confirmed' && x.appointment_date <= today;
            return (
              <li key={x.id} className={`${a.rowItem} ${styles.item}`}>
                <div className={styles.when}>
                  <p className={styles.time}>{formatTime(x.start_time)}</p>
                  <p className={a.muted}>
                    {weekdayShort(x.appointment_date)} · {formatShortDate(x.appointment_date)}
                  </p>
                </div>

                <div className={styles.who}>
                  <p className={a.strong}>{x.customer_name}</p>
                  <p className={a.muted}>{x.services?.name ?? 'Procedimento removido'}</p>
                  <p className={a.small}>
                    <a href={whatsappLinkForCustomer(x.customer_phone)} target="_blank" rel="noopener noreferrer">
                      {formatStoredPhone(x.customer_phone)}
                    </a>
                  </p>
                </div>

                <div className={styles.status}>
                  <StatusBadge status={x.status} />
                </div>

                <div className={styles.actions}>
                  {confirmCancel === x.id ? (
                    <>
                      <span className={a.small}>Cancelar esta reserva?</span>
                      <Button size="sm" loading={busy} onClick={() => void change(x.id, 'cancelled')}>
                        Sim, cancelar
                      </Button>
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirmCancel(null)}>
                        Voltar
                      </Button>
                    </>
                  ) : (
                    <>
                      {x.status === 'pending' && (
                        <Button size="sm" loading={busy} onClick={() => void change(x.id, 'confirmed')}>
                          Confirmar
                        </Button>
                      )}
                      {canComplete && (
                        <Button size="sm" variant="secondary" loading={busy} onClick={() => void change(x.id, 'completed')}>
                          Concluir
                        </Button>
                      )}
                      {open && (
                        <Button size="sm" variant="secondary" disabled={busy} onClick={() => setReschedule(x)}>
                          Alterar horário
                        </Button>
                      )}
                      {open && (
                        <Button size="sm" variant="text" disabled={busy} onClick={() => setConfirmCancel(x.id)}>
                          Cancelar
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {reschedule && (
        <RescheduleModal
          appointment={reschedule}
          onClose={() => setReschedule(null)}
          onDone={() => {
            setReschedule(null);
            list.reload();
          }}
        />
      )}
    </div>
  );
}

function RescheduleModal({
  appointment,
  onClose,
  onDone,
}: {
  appointment: Appointment;
  onClose: () => void;
  onDone: () => void;
}) {
  const today = todayInBusinessZone();
  const [date, setDate] = useState(appointment.appointment_date);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date || date < today) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setSlots(null);
    setTime('');
    fetchAdminSlots(appointment.service_id, date, appointment.id)
      .then((s) => !cancelled && setSlots(s))
      .catch((err: unknown) => {
        if (cancelled) return;
        setSlots([]);
        setError(friendlyAdminError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [date, today, appointment.id, appointment.service_id]);

  async function submit() {
    if (!time) return;
    setBusy(true);
    setError('');
    try {
      await rescheduleAppointment(appointment.id, date, time);
      onDone();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Alterar horário" onClose={onClose} dismissible={!busy}>
      <div className={a.formGrid}>
        <p className={a.muted}>
          {appointment.customer_name} · {appointment.services?.name}
          <br />
          Atual: {formatShortDate(appointment.appointment_date)} às {formatTime(appointment.start_time)}
        </p>
        <label className={a.field}>
          <span className={a.label}>Nova data</span>
          <input type="date" className={a.control} min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <div className={a.field}>
          <span className={a.label}>Horários livres</span>
          {slots === null ? (
            <Spinner label="Buscando horários" />
          ) : slots.length === 0 ? (
            <p className={a.help}>Nenhum horário livre nesta data (agenda fechada, dia bloqueado ou limite do dia atingido).</p>
          ) : (
            <div className={styles.slots} role="radiogroup" aria-label="Horários livres">
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={time === s}
                  className={styles.slot}
                  onClick={() => setTime(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p className={a.fieldError} role="alert">
            {error}
          </p>
        )}
        <div className={a.actions}>
          <Button loading={busy} disabled={!time} onClick={() => void submit()}>
            Salvar novo horário
          </Button>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
