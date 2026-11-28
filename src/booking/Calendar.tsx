import { buildMonthGrid, formatLongDate, monthLabel, WEEKDAYS_SHORT } from '@/lib/dates';
import styles from './Calendar.module.css';

interface Props {
  year: number;
  month0: number;
  available: ReadonlySet<string>;
  selected: string | null;
  today: string;
  loading: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (iso: string) => void;
}

export function Calendar({
  year,
  month0,
  available,
  selected,
  today,
  loading,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  onSelect,
}: Props) {
  const weeks = buildMonthGrid(year, month0);

  return (
    <div className={styles.calendar} aria-busy={loading}>
      <div className={styles.nav}>
        <button type="button" className={styles.navBtn} onClick={onPrev} disabled={!canGoPrev} aria-label="Mês anterior">
          <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true">
            <path d="M8 1L2 8l6 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h3 className={styles.month} aria-live="polite">
          {monthLabel(year, month0)}
        </h3>
        <button type="button" className={styles.navBtn} onClick={onNext} disabled={!canGoNext} aria-label="Próximo mês">
          <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true">
            <path d="M2 1l6 7-6 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className={styles.weekdays} aria-hidden="true">
        {WEEKDAYS_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className={`${styles.grid} ${loading ? styles.loading : ''}`} role="grid" aria-label={monthLabel(year, month0)}>
        {weeks.map((week, wi) => (
          <div className={styles.week} role="row" key={wi}>
            {week.map((iso, di) => {
              if (!iso) return <span key={di} className={styles.blank} role="gridcell" />;
              const isAvailable = !loading && available.has(iso);
              const isSelected = selected === iso;
              const isToday = iso === today;
              const day = Number(iso.slice(8));
              return (
                <span role="gridcell" key={iso} className={styles.cell}>
                  <button
                    type="button"
                    className={[
                      styles.day,
                      isAvailable ? styles.available : '',
                      isSelected ? styles.selected : '',
                      isToday ? styles.today : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={!isAvailable}
                    aria-pressed={isSelected}
                    aria-label={`${formatLongDate(iso)}${isAvailable ? '' : ', indisponível'}`}
                    onClick={() => onSelect(iso)}
                  >
                    {day}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <p className={styles.legend}>
        <span className={styles.dot} aria-hidden="true" /> Datas com horários disponíveis
      </p>
    </div>
  );
}
