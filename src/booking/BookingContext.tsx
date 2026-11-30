import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Service } from '@/types';
import { prefetchCurrentMonth, warmUpAvailability } from '@/services/bookingApi';

// O modal só é baixado quando alguém clica em "Agendar": o carregamento inicial do site fica leve.
const loadModal = () => import('./BookingModal');
const BookingModal = lazy(loadModal);

interface BookingContextValue {
  /** Abre o fluxo de agendamento; com um serviço, pula direto para a escolha da data. */
  openBooking: (service?: Service) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [service, setService] = useState<Service | null>(null);
  // chave nova a cada abertura: o fluxo sempre começa limpo
  const [session, setSession] = useState(0);

  // Com o site já carregado e a página parada, baixa o modal e "acorda" a função de
  // disponibilidade: o primeiro clique em "Agendar" deixa de esperar por isso.
  useEffect(() => {
    const run = () => {
      void loadModal();
      warmUpAvailability();
    };
    const t = globalThis.setTimeout(run, 1200);
    return () => globalThis.clearTimeout(t);
  }, []);

  const openBooking = useCallback((s?: Service) => {
    warmUpAvailability();
    if (s) prefetchCurrentMonth(s.id);
    setService(s ?? null);
    setSession((n) => n + 1);
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ openBooking }), [openBooking]);

  return (
    <BookingContext.Provider value={value}>
      {children}
      {open && (
        <Suspense fallback={null}>
          <BookingModal key={session} initialService={service} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </BookingContext.Provider>
  );
}

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking precisa estar dentro de <BookingProvider>');
  return ctx;
}
