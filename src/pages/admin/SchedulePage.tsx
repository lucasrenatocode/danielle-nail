import { useEffect, useState, type FormEvent } from 'react';
import a from '@/admin/admin.module.css';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { formatShortDate, formatTime, todayInBusinessZone, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '@/lib/dates';
import { friendlyAdminError } from '@/lib/errors';
import {
  addBlockedDate,
  addBlockedTime,
  getSettings,
  listBlockedDates,
  listBlockedTimes,
  removeBlockedDate,
  removeBlockedTime,
  updateSettings,
} from '@/services/adminApi';
import type { BusinessSettings } from '@/types';
import styles from './Schedule.module.css';

export function SchedulePage() {
  const settings = useAsync(getSettings, []);
  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.title}>Agenda</h1>
          <p className={a.sub}>Defina quando você atende. As clientes só veem os horários criados a partir destas regras.</p>
        </div>
      </div>

      {settings.status === 'loading' && (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <Spinner label="Carregando configurações" />
        </div>
      )}
      {settings.status === 'error' && (
        <div className={`${a.banner} ${a.bannerError}`} role="alert">
          {friendlyAdminError(settings.error)}
        </div>
      )}
      {settings.status === 'ok' && <SettingsForm initial={settings.data} />}

      <BlockedDates />
      <BlockedTimes />
    </div>
  );
}

// ------------------------------------------------------------------ funcionamento
interface Draft {
  days: number[];
  open: string;
  close: string;
  breakStart: string;
  breakEnd: string;
  step: string;
  buffer: string;
  notice: string;
  horizon: string;
  max: string;
}

function toDraft(s: BusinessSettings): Draft {
  return {
    days: s.business_days,
    open: s.opening_time ? formatTime(s.opening_time) : '',
    close: s.closing_time ? formatTime(s.closing_time) : '',
    breakStart: s.break_start ? formatTime(s.break_start) : '',
    breakEnd: s.break_end ? formatTime(s.break_end) : '',
    step: String(s.slot_step_minutes),
    buffer: String(s.buffer_minutes),
    notice: String(s.min_notice_minutes),
    horizon: String(s.booking_horizon_days),
    max: String(s.max_daily_appointments),
  };
}

function intInRange(v: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(v.trim())) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

function SettingsForm({ initial }: { initial: BusinessSettings }) {
  const [d, setD] = useState<Draft>(() => toDraft(initial));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setMsg(null);
    setD((prev) => ({ ...prev, [k]: v }));
  };
  const toggleDay = (n: number) => set('days', d.days.includes(n) ? d.days.filter((x) => x !== n) : [...d.days, n].sort());

  async function submit(e: FormEvent) {
    e.preventDefault();
    const step = intInRange(d.step, 5, 240);
    const buffer = intInRange(d.buffer, 0, 240);
    const notice = intInRange(d.notice, 0, 10080);
    const horizon = intInRange(d.horizon, 1, 365);
    const max = intInRange(d.max, 1, 10);
    if (step === null || buffer === null || notice === null || horizon === null || max === null) {
      setMsg({ ok: false, text: 'Revise os números: o limite diário vai de 1 a 10; o intervalo entre horários, de 5 a 240 minutos.' });
      return;
    }
    if ((d.open && !d.close) || (!d.open && d.close) || (d.open && d.close && d.close <= d.open)) {
      setMsg({ ok: false, text: 'Informe abertura e fechamento, com o fechamento depois da abertura.' });
      return;
    }
    if (
      (d.breakStart && !d.breakEnd) ||
      (!d.breakStart && d.breakEnd) ||
      (d.breakStart && d.breakEnd && d.breakEnd <= d.breakStart)
    ) {
      setMsg({ ok: false, text: 'Informe o início e o fim do almoço, com o fim depois do início (ou deixe os dois vazios).' });
      return;
    }
    setBusy(true);
    try {
      await updateSettings({
        business_days: d.days,
        opening_time: d.open || null,
        closing_time: d.close || null,
        break_start: d.breakStart || null,
        break_end: d.breakEnd || null,
        slot_step_minutes: step,
        buffer_minutes: buffer,
        min_notice_minutes: notice,
        booking_horizon_days: horizon,
        max_daily_appointments: max,
      });
      setMsg({ ok: true, text: 'Configurações salvas.' });
    } catch (err) {
      setMsg({ ok: false, text: friendlyAdminError(err) });
    } finally {
      setBusy(false);
    }
  }

  const incomplete = !d.open || !d.close || d.days.length === 0;

  return (
    <form className={a.panel} onSubmit={submit} noValidate>
      <h2 className={a.panelTitle}>Dias e horário de funcionamento</h2>
      <p className={a.panelHint}>
        {incomplete ? 'Enquanto estes campos estiverem vazios, nenhum horário é oferecido no site.' : 'Alterações valem para novas reservas; as já feitas não mudam.'}
      </p>

      <div className={a.formGrid}>
        <fieldset className={styles.days}>
          <legend className={a.label}>Dias de atendimento</legend>
          <div className={styles.dayRow}>
            {WEEKDAYS_SHORT.map((label, n) => (
              <button
                key={label}
                type="button"
                className={styles.day}
                aria-pressed={d.days.includes(n)}
                aria-label={WEEKDAYS_LONG[n]}
                onClick={() => toggleDay(n)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className={a.row2}>
          <label className={a.field}>
            <span className={a.label}>Abertura</span>
            <input type="time" className={a.control} value={d.open} onChange={(e) => set('open', e.target.value)} />
          </label>
          <label className={a.field}>
            <span className={a.label}>Fechamento</span>
            <input type="time" className={a.control} value={d.close} onChange={(e) => set('close', e.target.value)} />
          </label>
        </div>

        <div className={a.row2}>
          <label className={a.field}>
            <span className={a.label}>Início do almoço</span>
            <input type="time" className={a.control} value={d.breakStart} onChange={(e) => set('breakStart', e.target.value)} />
            <span className={a.help}>Nenhum horário é oferecido durante a pausa. Deixe vazio se não houver.</span>
          </label>
          <label className={a.field}>
            <span className={a.label}>Fim do almoço</span>
            <input type="time" className={a.control} value={d.breakEnd} onChange={(e) => set('breakEnd', e.target.value)} />
            <span className={a.help}>Os horários recomeçam a contar a partir daqui.</span>
          </label>
        </div>

        <div className={a.row2}>
          <NumberField label="Limite de atendimentos por dia" help="De 1 a 10." value={d.max} onChange={(v) => set('max', v)} />
          <NumberField label="Intervalo entre horários (min)" help="De quantos em quantos minutos um horário é oferecido." value={d.step} onChange={(v) => set('step', v)} />
          <NumberField label="Pausa entre atendimentos (min)" help="Tempo livre depois de cada atendimento." value={d.buffer} onChange={(v) => set('buffer', v)} />
          <NumberField label="Antecedência mínima (min)" help="Ex.: 120 = só reservas com 2 h de antecedência." value={d.notice} onChange={(v) => set('notice', v)} />
          <NumberField label="Agenda aberta por (dias)" help="Até quantos dias à frente a cliente pode reservar." value={d.horizon} onChange={(v) => set('horizon', v)} />
        </div>

        {msg && (
          <div className={`${a.banner} ${msg.ok ? a.bannerOk : a.bannerError}`} role={msg.ok ? 'status' : 'alert'}>
            {msg.text}
          </div>
        )}
        <div className={a.actions}>
          <Button type="submit" loading={busy}>
            Salvar configurações
          </Button>
        </div>
      </div>
    </form>
  );
}

function NumberField({ label, help, value, onChange }: { label: string; help: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className={a.field}>
      <span className={a.label}>{label}</span>
      <input className={a.control} inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} />
      <span className={a.help}>{help}</span>
    </label>
  );
}

// ------------------------------------------------------------------ datas bloqueadas
function BlockedDates() {
  const today = todayInBusinessZone();
  const list = useAsync(listBlockedDates, []);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!date) return setError('Escolha a data.');
    setBusy(true);
    setError('');
    try {
      await addBlockedDate(date, reason);
      setDate('');
      setReason('');
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    try {
      await removeBlockedDate(id);
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    }
  }

  const upcoming = list.status === 'ok' ? list.data.filter((b) => b.blocked_date >= today) : [];
  return (
    <section className={a.panel} aria-labelledby="bd">
      <h2 id="bd" className={a.panelTitle}>
        Datas bloqueadas
      </h2>
      <p className={a.panelHint}>Dias inteiros sem atendimento (folga, feriado, viagem).</p>
      <form className={styles.inline} onSubmit={add} noValidate>
        <label className={a.field}>
          <span className={a.label}>Data</span>
          <input type="date" className={a.control} min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className={a.field}>
          <span className={a.label}>Motivo (opcional)</span>
          <input className={a.control} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <Button type="submit" loading={busy} variant="secondary">
          Bloquear data
        </Button>
      </form>
      {error && (
        <p className={a.fieldError} role="alert">
          {error}
        </p>
      )}
      {list.status === 'ok' &&
        (upcoming.length === 0 ? (
          <p className={a.empty}>Nenhuma data bloqueada.</p>
        ) : (
          <ul className={a.rows} style={{ marginTop: 16 }}>
            {upcoming.map((b) => (
              <li key={b.id} className={`${a.rowItem} ${styles.listRow}`}>
                <span>
                  <strong>{formatShortDate(b.blocked_date)}</strong>
                  {b.reason ? <span className={a.muted}> · {b.reason}</span> : null}
                </span>
                <Button size="sm" variant="text" onClick={() => void remove(b.id)}>
                  Liberar
                </Button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

// ------------------------------------------------------------------ horários bloqueados
function BlockedTimes() {
  const today = todayInBusinessZone();
  const list = useAsync(listBlockedTimes, []);
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setError(''), [date, start, end]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!date || !start || !end) return setError('Informe data, início e fim.');
    if (end <= start) return setError('O fim deve ser depois do início.');
    setBusy(true);
    try {
      await addBlockedTime(date, start, end, reason);
      setStart('');
      setEnd('');
      setReason('');
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    try {
      await removeBlockedTime(id);
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    }
  }

  const upcoming = list.status === 'ok' ? list.data.filter((b) => b.blocked_date >= today) : [];
  return (
    <section className={a.panel} aria-labelledby="bt">
      <h2 id="bt" className={a.panelTitle}>
        Horários bloqueados
      </h2>
      <p className={a.panelHint}>Parte de um dia sem atendimento (consulta, almoço longo, compromisso).</p>
      <form className={styles.inline} onSubmit={add} noValidate>
        <label className={a.field}>
          <span className={a.label}>Data</span>
          <input type="date" className={a.control} min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className={a.field}>
          <span className={a.label}>Das</span>
          <input type="time" className={a.control} value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className={a.field}>
          <span className={a.label}>Até</span>
          <input type="time" className={a.control} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label className={a.field}>
          <span className={a.label}>Motivo (opcional)</span>
          <input className={a.control} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <Button type="submit" loading={busy} variant="secondary">
          Bloquear horário
        </Button>
      </form>
      {error && (
        <p className={a.fieldError} role="alert">
          {error}
        </p>
      )}
      {list.status === 'ok' &&
        (upcoming.length === 0 ? (
          <p className={a.empty}>Nenhum horário bloqueado.</p>
        ) : (
          <ul className={a.rows} style={{ marginTop: 16 }}>
            {upcoming.map((b) => (
              <li key={b.id} className={`${a.rowItem} ${styles.listRow}`}>
                <span>
                  <strong>
                    {formatShortDate(b.blocked_date)} · {formatTime(b.start_time)}–{formatTime(b.end_time)}
                  </strong>
                  {b.reason ? <span className={a.muted}> · {b.reason}</span> : null}
                </span>
                <Button size="sm" variant="text" onClick={() => void remove(b.id)}>
                  Liberar
                </Button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
