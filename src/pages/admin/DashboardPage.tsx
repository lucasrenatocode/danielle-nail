import { Link } from 'react-router-dom';
import a from '@/admin/admin.module.css';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { BUSINESS } from '@/lib/config';
import { addDays, formatLongDate, formatTime, parseISODate, todayInBusinessZone, WEEKDAYS_SHORT, formatDayMonth } from '@/lib/dates';
import { formatStoredPhone } from '@/lib/format';
import { friendlyAdminError } from '@/lib/errors';
import { listAppointments, listBlockedDates, getSettings } from '@/services/adminApi';
import type { Appointment } from '@/types';
import { nowTimeInBusinessZone, Pips, StatusBadge } from './shared';
import styles from './Dashboard.module.css';

const OVERVIEW_DAYS = 14;

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function DashboardPage() {
  const today = todayInBusinessZone();
  const data = useAsync(async () => {
    const [settings, appointments, blocked] = await Promise.all([
      getSettings(),
      listAppointments({ from: today, to: addDays(today, OVERVIEW_DAYS - 1), limit: 400 }),
      listBlockedDates(),
    ]);
    return { settings, appointments, blocked };
  }, [today]);

  if (data.status === 'loading') {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 260 }}>
        <Spinner label="Carregando painel" />
      </div>
    );
  }
  if (data.status === 'error') {
    return (
      <div className={`${a.banner} ${a.bannerError}`} role="alert">
        {friendlyAdminError(data.error)}{' '}
        <button type="button" onClick={data.reload} style={{ textDecoration: 'underline', background: 'none', border: 0, color: 'inherit' }}>
          Tentar novamente
        </button>
      </div>
    );
  }

  const { settings, appointments, blocked } = data.data;
  const max = settings.max_daily_appointments;
  const active = appointments.filter((x) => x.status !== 'cancelled');
  const byDate = new Map<string, Appointment[]>();
  for (const x of active) byDate.set(x.appointment_date, [...(byDate.get(x.appointment_date) ?? []), x]);

  const todays = byDate.get(today) ?? [];
  const remaining = Math.max(0, max - todays.length);
  const nowTime = nowTimeInBusinessZone(settings.timezone || BUSINESS.timezone);
  const upcoming = active
    .filter((x) => (x.status === 'pending' || x.status === 'confirmed') && (x.appointment_date > today || formatTime(x.start_time) >= nowTime))
    .slice(0, 6);
  const pending = appointments.filter((x) => x.status === 'pending').length;
  const blockedSet = new Set(blocked.map((b) => b.blocked_date));
  const notConfigured = !settings.opening_time || !settings.closing_time || settings.business_days.length === 0;

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.title}>Painel</h1>
          <p className={a.sub}>{capitalize(formatLongDate(today))}</p>
        </div>
      </div>

      {notConfigured && (
        <div className={a.banner} role="status">
          <strong>A agenda ainda não está aberta.</strong> Defina os dias e o horário de funcionamento em{' '}
          <Link to="/admin/agenda">Agenda</Link> — até lá, nenhum horário aparece para as clientes.
        </div>
      )}

      {pending > 0 && (
        <div className={a.banner} role="status">
          {pending === 1 ? '1 reserva aguarda' : `${pending} reservas aguardam`} sua confirmação.{' '}
          <Link to="/admin/agendamentos">Ver agendamentos</Link>
        </div>
      )}

      <div className={styles.top}>
        <section className={a.panel} aria-labelledby="vagas">
          <h2 id="vagas" className={a.panelTitle}>
            Vagas de hoje
          </h2>
          <p className={styles.big}>
            {todays.length} <span>de {max}</span>
          </p>
          <Pips used={todays.length} max={max} />
          <p className={a.help} style={{ marginTop: 12 }}>
            {todays.length} {todays.length === 1 ? 'vaga ocupada' : 'vagas ocupadas'} · {remaining}{' '}
            {remaining === 1 ? 'restante' : 'restantes'}
          </p>
        </section>

        <section className={a.panel} aria-labelledby="proximos">
          <h2 id="proximos" className={a.panelTitle}>
            Próximos atendimentos
          </h2>
          {upcoming.length === 0 ? (
            <p className={a.empty}>Nenhum atendimento marcado para os próximos dias.</p>
          ) : (
            <ul className={a.rows}>
              {upcoming.map((x) => (
                <li key={x.id} className={`${a.rowItem} ${styles.next}`}>
                  <div>
                    <p className={a.strong}>
                      {x.appointment_date === today ? 'Hoje' : formatDayMonth(x.appointment_date)} · {formatTime(x.start_time)}
                    </p>
                    <p className={a.muted}>
                      {x.customer_name} · {x.services?.name ?? 'Procedimento'}
                    </p>
                    <p className={`${a.muted} ${a.small}`}>{formatStoredPhone(x.customer_phone)}</p>
                  </div>
                  <StatusBadge status={x.status} />
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 16 }}>
            <Button to="/admin/agendamentos" variant="text" size="sm">
              Ver todos os agendamentos
            </Button>
          </div>
        </section>
      </div>

      <section className={a.panel} aria-labelledby="visao">
        <h2 id="visao" className={a.panelTitle}>
          Agenda dos próximos {OVERVIEW_DAYS} dias
        </h2>
        <p className={a.panelHint}>Vagas ocupadas por dia, considerando o limite de {max} atendimentos.</p>
        <ul className={a.rows}>
          {Array.from({ length: OVERVIEW_DAYS }, (_, i) => addDays(today, i)).map((d) => {
            const dow = parseISODate(d).getDay();
            const used = (byDate.get(d) ?? []).length;
            const isBlocked = blockedSet.has(d);
            const closed = !settings.business_days.includes(dow);
            return (
              <li key={d} className={`${a.rowItem} ${styles.day}`}>
                <span className={a.strong}>
                  {WEEKDAYS_SHORT[dow]} {formatDayMonth(d)}
                  {d === today ? ' · hoje' : ''}
                </span>
                {isBlocked ? (
                  <span className={a.muted}>Data bloqueada</span>
                ) : closed ? (
                  <span className={a.muted}>Sem atendimento</span>
                ) : (
                  <span className={styles.dayPips}>
                    <Pips used={used} max={max} />
                    <span className={a.muted}>
                      {used}/{max}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
