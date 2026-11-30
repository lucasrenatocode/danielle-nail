import { useEffect, useMemo, useRef, useState } from 'react';
import type { Service } from '@/types';
import { fetchAvailableDates, prefetchDates, prefetchSlots } from '@/services/bookingApi';
import { useAsync } from '@/hooks/useAsync';
import { addMonths, firstOfMonth, lastOfMonth, parseISODate, todayInBusinessZone } from '@/lib/dates';
import { friendlyBookingError, errorCode } from '@/lib/errors';
import { CONTACT } from '@/lib/config';
import { GENERAL_WHATSAPP_MESSAGE, whatsappLink } from '@/lib/whatsapp';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Calendar } from '../Calendar';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

interface Props {
  service: Service;
  selected: string | null;
  onSelect: (date: string) => void;
}

export function DateStep({ service, selected, onSelect }: Props) {
  const today = todayInBusinessZone();
  const [view, setView] = useState(() => {
    const t = parseISODate(today);
    return { year: t.getFullYear(), month0: t.getMonth() };
  });
  const userNavigated = useRef(false);
  const autoJumps = useRef(0);

  const monthStart = firstOfMonth(view.year, view.month0);
  const from = monthStart < today ? today : monthStart;
  const to = lastOfMonth(view.year, view.month0);

  const result = useAsync(() => fetchAvailableDates(service.id, from, to), [service.id, from, to]);

  const available = useMemo(() => new Set(result.status === 'ok' ? result.data.dates : []), [result]);

  // Se o mês atual não tem datas, avança sozinho (até 3 meses) para mostrar a próxima disponível.
  useEffect(() => {
    if (result.status !== 'ok' || userNavigated.current || autoJumps.current >= 3) return;
    const { configured, dates, horizon_end } = result.data;
    if (!configured || dates.length > 0) return;
    const next = addMonths(view.year, view.month0, 1);
    if (firstOfMonth(next.year, next.month0) > horizon_end) return;
    autoJumps.current += 1;
    setView(next);
  }, [result, view.year, view.month0]);

  // Enquanto a cliente olha o calendário, já busca os horários da 1ª data livre e o mês seguinte.
  useEffect(() => {
    if (result.status !== 'ok') return;
    const first = result.data.dates[0];
    if (first) prefetchSlots(service.id, first);
    const n = addMonths(view.year, view.month0, 1);
    const nextStart = firstOfMonth(n.year, n.month0);
    if (nextStart <= result.data.horizon_end) prefetchDates(service.id, nextStart, lastOfMonth(n.year, n.month0));
  }, [result, service.id, view.year, view.month0]);

  const horizonEnd = result.status === 'ok' ? result.data.horizon_end : null;
  const next = addMonths(view.year, view.month0, 1);
  const canGoNext = horizonEnd ? firstOfMonth(next.year, next.month0) <= horizonEnd : true;
  const todayDate = parseISODate(today);
  const canGoPrev = view.year > todayDate.getFullYear() || view.month0 > todayDate.getMonth();

  const notConfigured =
    (result.status === 'ok' && !result.data.configured) ||
    (result.status === 'error' && errorCode(result.error) === 'not_configured');

  return (
    <section>
      <StepHeading title="Escolha a data" hint={`Procedimento: ${service.name}`} />
      <div className={styles.content}>
        {notConfigured ? (
          <EmptyState
            title="Agenda ainda não aberta"
            action={
              <Button href={whatsappLink(GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                Falar no WhatsApp
              </Button>
            }
          >
            A Danielle ainda não liberou datas para agendamento online. Combine seu horário em {CONTACT.whatsappDisplay}.
          </EmptyState>
        ) : result.status === 'error' ? (
          <EmptyState
            tone="error"
            title="Não foi possível carregar as datas"
            action={
              <Button variant="secondary" size="sm" onClick={result.reload}>
                Tentar novamente
              </Button>
            }
          >
            {friendlyBookingError(result.error)}
          </EmptyState>
        ) : (
          <>
            <Calendar
              year={view.year}
              month0={view.month0}
              available={available}
              selected={selected}
              today={today}
              loading={result.status === 'loading'}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
              onPrev={() => {
                userNavigated.current = true;
                setView((v) => addMonths(v.year, v.month0, -1));
              }}
              onNext={() => {
                userNavigated.current = true;
                setView((v) => addMonths(v.year, v.month0, 1));
              }}
              onSelect={onSelect}
            />
            {result.status === 'ok' && result.data.dates.length === 0 && !canGoNext && (
              <p className={styles.notice}>
                Não há datas livres neste período. Fale com a Danielle pelo WhatsApp para verificar outras opções.
              </p>
            )}
            {result.status === 'ok' && result.data.dates.length === 0 && canGoNext && (
              <p className={styles.notice}>Sem datas livres neste mês. Use a seta para ver o próximo mês.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
