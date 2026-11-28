import type { Session } from '@supabase/supabase-js';
import { ApiError } from '@/lib/errors';
import { fromPostgrestError, requireClient } from './client';

export async function getSession(): Promise<Session | null> {
  const { data, error } = await requireClient().auth.getSession();
  if (error) throw new ApiError(error.message);
  return data.session;
}

export function onAuthChange(cb: (event: string, session: Session | null) => void): () => void {
  const { data } = requireClient().auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password });
  // Mensagem única: não revela se o e-mail existe.
  if (error) throw new ApiError('invalid_credentials');
}

export async function signOut(): Promise<void> {
  await requireClient().auth.signOut();
}

export async function requestPasswordReset(email: string): Promise<void> {
  const redirectTo = `${window.location.origin}/admin/redefinir-senha`;
  // O resultado é ignorado de propósito: a tela sempre responde igual (sem enumeração de contas).
  await requireClient().auth.resetPasswordForEmail(email, { redirectTo });
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await requireClient().auth.updateUser({ password });
  if (error) throw new ApiError(error.message);
}

/**
 * Consulta o papel no banco. A decisão real de acesso é das policies de RLS;
 * isto apenas evita mostrar o painel a quem não é administradora.
 */
export async function fetchIsAdmin(userId: string): Promise<boolean> {
  const { data, error } = await requireClient()
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw fromPostgrestError(error);
  return data?.role === 'admin';
}
