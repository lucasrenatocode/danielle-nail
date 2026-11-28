import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchIsAdmin, getSession, onAuthChange, signOut } from '@/services/authApi';

export type AuthStatus = 'loading' | 'unconfigured' | 'anon' | 'forbidden' | 'admin' | 'error';

interface AuthValue {
  status: AuthStatus;
  session: Session | null;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isSupabaseConfigured ? 'loading' : 'unconfigured');
  const [session, setSession] = useState<Session | null>(null);

  const evaluate = useCallback(async (next: Session | null) => {
    setSession(next);
    if (!next) {
      setStatus('anon');
      return;
    }
    try {
      // A autorização REAL está nas policies de RLS; isto só decide o que exibir.
      setStatus((await fetchIsAdmin(next.user.id)) ? 'admin' : 'forbidden');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    getSession()
      .then((s) => {
        if (!cancelled) void evaluate(s);
      })
      .catch(() => !cancelled && setStatus('error'));
    // Não chamar o Supabase de dentro do callback (risco de travar): adia para o próximo ciclo.
    const off = onAuthChange((_event, s) => {
      setTimeout(() => !cancelled && void evaluate(s), 0);
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [evaluate]);

  const logout = useCallback(async () => {
    await signOut();
  }, []);

  const value = useMemo(() => ({ status, session, logout }), [status, session, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
