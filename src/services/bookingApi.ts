import type { AvailableDatesResponse, BookingConfirmation } from '@/types';
import { callFunction } from './client';
import { lastOfMonth, parseISODate, todayInBusinessZone } from '@/lib/dates';

/**
 * Cache curto em memória: voltar um passo ou reabrir um mês já visto é instantâneo, e pedidos
 * iguais ao mesmo tempo viram uma chamada só. A reserva sempre é validada de novo no servidor,
 * então um dado levemente antigo nunca causa conflito.
 */
const CACHE_TTL_MS = 45_000;
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.promise as Promise<T>;
  const promise = load();
  cache.set(key, { at: Date.now(), promise });
  promise.catch(() => {
    if (cache.get(key)?.promise === promise) cache.delete(key);
  });
  return promise;
}

export function clearAvailabilityCache() {
  cache.clear();
}

export function fetchAvailableDates(serviceId: string, from: string, to: string) {
  return cached(`dates:${serviceId}:${from}:${to}`, () =>
    callFunction<AvailableDatesResponse>('availability', {
      action: 'dates',
      service_id: serviceId,
      from,
      to,
    }),
  );
}

export async function fetchAvailableSlots(serviceId: string, date: string): Promise<string[]> {
  const res = await cached(`slots:${serviceId}:${date}`, () =>
    callFunction<{ slots: string[] }>('availability', {
      action: 'slots',
      service_id: serviceId,
      date,
    }),
  );
  return res.slots;
}

/** Busca antes de precisar (erros são ignorados: a tela pede de novo quando for usar). */
export function prefetchDates(serviceId: string, from: string, to: string) {
  void fetchAvailableDates(serviceId, from, to).catch(() => undefined);
}
export function prefetchSlots(serviceId: string, date: string) {
  void fetchAvailableSlots(serviceId, date).catch(() => undefined);
}

/** Mesmo intervalo que a tela de datas pede ao abrir: quando ela abre, a resposta já está pronta. */
export function prefetchCurrentMonth(serviceId: string) {
  const today = todayInBusinessZone();
  const t = parseISODate(today);
  prefetchDates(serviceId, today, lastOfMonth(t.getFullYear(), t.getMonth()));
}

let warmed = 0;
/** "Acorda" a função de disponibilidade (a primeira chamada após um tempo parado é a mais lenta). */
export function warmUpAvailability() {
  if (Date.now() - warmed < 120_000) return;
  warmed = Date.now();
  callFunction('availability', { action: 'ping' }).catch(() => {
    warmed = 0;
  });
}

export interface BookingRequest {
  serviceId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  consent: boolean;
}

export async function createBooking(req: BookingRequest): Promise<BookingConfirmation> {
  try {
    const res = await callFunction<{ appointment: BookingConfirmation }>('book-appointment', {
      service_id: req.serviceId,
      date: req.date,
      time: req.time,
      name: req.name,
      phone: req.phone,
      consent: req.consent,
    });
    return res.appointment;
  } finally {
    // Uma reserva (ou tentativa) muda a disponibilidade: nada de dados antigos depois dela.
    clearAvailabilityCache();
  }
}
