import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { ApiError } from '@/lib/errors';

/** Retorna o cliente ou falha com um erro claro quando o Supabase não foi configurado. */
export function requireClient(): SupabaseClient {
  if (!supabase) throw new ApiError('not_configured_frontend');
  return supabase;
}

/** Chama uma Edge Function pública e traduz a resposta de erro em ApiError. */
export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  const client = requireClient();
  const { data, error } = await client.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const payload = (await error.context.json()) as { error?: string };
        throw new ApiError(payload.error ?? 'internal_error');
      } catch (inner) {
        if (inner instanceof ApiError) throw inner;
        throw new ApiError('internal_error');
      }
    }
    throw new ApiError('network');
  }
  return data as T;
}

/** Converte erro do PostgREST/Postgres em ApiError com a mensagem estável do banco. */
export function fromPostgrestError(error: { message: string; code?: string }): ApiError {
  return new ApiError(error.message || error.code || 'internal_error');
}
