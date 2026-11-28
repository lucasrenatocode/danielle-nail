import { BUSINESS } from './config';

export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
export const WEEKDAYS_LONG = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** Date local -> "YYYY-MM-DD" (sem passar por UTC). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" -> Date ao meio-dia local (evita saltos de fuso). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

/** Data de hoje no fuso do negócio (a mesma referência usada pelo servidor). */
export function todayInBusinessZone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(now);
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseISODate(iso));
}

/** "2026-12-04" -> "04/12/2026" */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
    .format(parseISODate(iso))
    .replace('.', '');
}

export function weekdayShort(iso: string): string {
  return WEEKDAYS_SHORT[parseISODate(iso).getDay()] ?? '';
}

/** "09:00:00" -> "09:00" */
export function formatTime(t: string): string {
  return t.slice(0, 5);
}

export function monthLabel(year: number, month0: number): string {
  const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
    new Date(year, month0, 1, 12),
  );
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function firstOfMonth(year: number, month0: number): string {
  return toISODate(new Date(year, month0, 1, 12));
}

export function lastOfMonth(year: number, month0: number): string {
  return toISODate(new Date(year, month0 + 1, 0, 12));
}

export function addMonths(year: number, month0: number, delta: number): { year: number; month0: number } {
  const d = new Date(year, month0 + delta, 1, 12);
  return { year: d.getFullYear(), month0: d.getMonth() };
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Semanas (domingo a sábado) de um mês; células fora do mês são null. */
export function buildMonthGrid(year: number, month0: number): (string | null)[][] {
  const first = new Date(year, month0, 1, 12);
  const daysInMonth = new Date(year, month0 + 1, 0, 12).getDate();
  const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toISODate(new Date(year, month0, d, 12)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
