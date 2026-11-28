import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Service } from '@/types';

// O modal só é baixado quando alguém clica em "Agendar": o carregamento inicial do site fica leve.
const BookingModal = lazy(() => import('./BookingModal'));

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

  const openBooking = useCallback((s?: Service) => {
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
