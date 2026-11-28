import type { Service } from '@/types';
import { fromPostgrestError, requireClient } from './client';

/** Serviços ativos, visíveis a qualquer visitante (RLS: somente active = true). */
export async function fetchPublicServices(): Promise<Service[]> {
  const { data, error } = await requireClient()
    .from('services')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw fromPostgrestError(error);
  return (data ?? []) as Service[];
}
