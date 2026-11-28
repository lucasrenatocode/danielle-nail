import { useCallback, useEffect, useState } from 'react';
import type { Service } from '@/types';
import { fetchPublicServices } from '@/services/servicesApi';
import { isSupabaseConfigured } from '@/lib/supabase';

type State =
  | { status: 'loading' }
  | { status: 'ready'; services: Service[] }
  | { status: 'error' }
  | { status: 'unconfigured' };

// Cache simples de módulo: a seção de Serviços e o modal de agendamento
// compartilham a mesma consulta.
let inflight: Promise<Service[]> | null = null;

function load(force = false): Promise<Service[]> {
  if (!inflight || force) {
    inflight = fetchPublicServices().catch((err) => {
      inflight = null;
      throw err;
    });
  }
  return inflight;
}

export function useServices() {
  const [state, setState] = useState<State>(
    isSupabaseConfigured ? { status: 'loading' } : { status: 'unconfigured' },
  );
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    setState({ status: 'loading' });
    load(tick > 0)
      .then((services) => !cancelled && setState({ status: 'ready', services }))
      .catch(() => !cancelled && setState({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
