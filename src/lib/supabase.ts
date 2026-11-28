import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Remove espaços e aspas que costumam sobrar ao colar valores no .env. */
function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/^["']|["']$/g, '').trim() : '';
}

const url = clean(import.meta.env.VITE_SUPABASE_URL);
const anonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function buildClient(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (!isHttpUrl(url)) {
    console.error(
      '[Supabase] VITE_SUPABASE_URL inválida. Use o formato https://SEU-PROJETO.supabase.co (sem aspas, com https://).',
    );
    return null;
  }
  try {
    return createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  } catch (err) {
    console.error('[Supabase] Não foi possível iniciar o cliente. Confira o .env.', err);
    return null;
  }
}

/**
 * Cliente público (chave anon). A Service Role Key NUNCA deve ser usada aqui:
 * ela só existe dentro das Edge Functions.
 * Sem configuração válida, o cliente é null — o app mostra avisos claros em vez de
 * simular dados ou quebrar a página.
 */
export const supabase: SupabaseClient | null = buildClient();

/** TRUE quando as variáveis de ambiente públicas estão definidas e válidas. */
export const isSupabaseConfigured = supabase !== null;