import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  buildMonthGrid,
  formatLongDate,
  formatShortDate,
  formatTime,
  parseISODate,
  todayInBusinessZone,
  toISODate,
} from './dates';

describe('dates', () => {
  it('ida e volta de ISO sem deslocar o dia por fuso', () => {
    for (const iso of ['2026-01-01', '2026-03-08', '2026-12-31', '2028-02-29']) {
      expect(toISODate(parseISODate(iso))).toBe(iso);
    }
  });

  it('formata datas em pt-BR', () => {
    expect(formatShortDate('2026-12-04')).toBe('04/12/2026');
    expect(formatLongDate('2026-12-04')).toBe('sexta-feira, 4 de dezembro de 2026');
    expect(formatTime('09:30:00')).toBe('09:30');
  });

  it('hoje no fuso do negócio: 01:00 UTC ainda é o dia anterior em Recife', () => {
    expect(todayInBusinessZone(new Date('2026-11-28T01:00:00Z'))).toBe('2026-11-27');
    expect(todayInBusinessZone(new Date('2026-11-28T04:00:00Z'))).toBe('2026-11-28');
  });

  it('soma dias e meses atravessando viradas', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths(2026, 11, 1)).toEqual({ year: 2027, month0: 0 });
    expect(addMonths(2026, 0, -1)).toEqual({ year: 2025, month0: 11 });
  });

  it('monta a grade do mês (domingo primeiro) com preenchimento nulo', () => {
    const weeks = buildMonthGrid(2026, 10); // novembro/2026 começa num domingo
    expect(weeks[0]?.[0]).toBe('2026-11-01');
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    const flat = weeks.flat().filter(Boolean);
    expect(flat).toHaveLength(30);

    const dec = buildMonthGrid(2026, 11); // dezembro/2026 começa numa terça
    expect(dec[0]?.slice(0, 2)).toEqual([null, null]);
    expect(dec[0]?.[2]).toBe('2026-12-01');
  });
});
