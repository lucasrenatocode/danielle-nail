import type {
  Appointment,
  AppointmentStatus,
  BlockedDate,
  BlockedTime,
  BusinessSettings,
  Service,
  ServiceInput,
} from '@/types';
import { fromPostgrestError, requireClient } from './client';

// ---------------------------------------------------------------- agendamentos
export interface AppointmentFilters {
  from?: string;
  to?: string;
  status?: AppointmentStatus | 'all';
  order?: 'asc' | 'desc';
  limit?: number;
}

export async function listAppointments(filters: AppointmentFilters = {}): Promise<Appointment[]> {
  let q = requireClient()
    .from('appointments')
    .select('*, services(name)')
    .order('appointment_date', { ascending: filters.order !== 'desc' })
    .order('start_time', { ascending: filters.order !== 'desc' })
    .limit(filters.limit ?? 500);
  if (filters.from) q = q.gte('appointment_date', filters.from);
  if (filters.to) q = q.lte('appointment_date', filters.to);
  if (filters.status && filters.status !== 'all') q = q.eq('status', filters.status);
  const { data, error } = await q;
  if (error) throw fromPostgrestError(error);
  return (data ?? []) as Appointment[];
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  const { error } = await requireClient().from('appointments').update({ status }).eq('id', id);
  if (error) throw fromPostgrestError(error);
}

export async function fetchAdminSlots(serviceId: string, date: string, excludeId: string): Promise<string[]> {
  const { data, error } = await requireClient().rpc('admin_available_slots', {
    p_service_id: serviceId,
    p_date: date,
    p_exclude_id: excludeId,
  });
  if (error) throw fromPostgrestError(error);
  return ((data ?? []) as string[]).map((t) => t.slice(0, 5));
}

export async function rescheduleAppointment(id: string, date: string, time: string): Promise<void> {
  const { error } = await requireClient().rpc('admin_reschedule_appointment', {
    p_id: id,
    p_date: date,
    p_start: time,
  });
  if (error) throw fromPostgrestError(error);
}

// ---------------------------------------------------------------- configurações
export async function getSettings(): Promise<BusinessSettings> {
  const { data, error } = await requireClient().from('business_settings').select('*').eq('id', true).single();
  if (error) throw fromPostgrestError(error);
  return data as BusinessSettings;
}

export type SettingsPatch = Partial<Omit<BusinessSettings, 'id' | 'timezone'>>;

export async function updateSettings(patch: SettingsPatch): Promise<BusinessSettings> {
  const { data, error } = await requireClient()
    .from('business_settings')
    .update(patch)
    .eq('id', true)
    .select('*')
    .single();
  if (error) throw fromPostgrestError(error);
  return data as BusinessSettings;
}

// ---------------------------------------------------------------- bloqueios
export async function listBlockedDates(): Promise<BlockedDate[]> {
  const { data, error } = await requireClient()
    .from('blocked_dates')
    .select('*')
    .order('blocked_date', { ascending: true });
  if (error) throw fromPostgrestError(error);
  return (data ?? []) as BlockedDate[];
}

export async function addBlockedDate(date: string, reason: string): Promise<void> {
  const { error } = await requireClient()
    .from('blocked_dates')
    .insert({ blocked_date: date, reason: reason.trim() || null });
  if (error) throw fromPostgrestError(error);
}

export async function removeBlockedDate(id: string): Promise<void> {
  const { error } = await requireClient().from('blocked_dates').delete().eq('id', id);
  if (error) throw fromPostgrestError(error);
}

export async function listBlockedTimes(): Promise<BlockedTime[]> {
  const { data, error } = await requireClient()
    .from('blocked_times')
    .select('*')
    .order('blocked_date', { ascending: true })
    .order('start_time', { ascending: true });
  if (error) throw fromPostgrestError(error);
  return (data ?? []) as BlockedTime[];
}

export async function addBlockedTime(date: string, start: string, end: string, reason: string): Promise<void> {
  const { error } = await requireClient()
    .from('blocked_times')
    .insert({ blocked_date: date, start_time: start, end_time: end, reason: reason.trim() || null });
  if (error) throw fromPostgrestError(error);
}

export async function removeBlockedTime(id: string): Promise<void> {
  const { error } = await requireClient().from('blocked_times').delete().eq('id', id);
  if (error) throw fromPostgrestError(error);
}

// ---------------------------------------------------------------- serviços
export async function listAllServices(): Promise<Service[]> {
  const { data, error } = await requireClient()
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw fromPostgrestError(error);
  return (data ?? []) as Service[];
}

export async function createService(input: ServiceInput): Promise<void> {
  const { error } = await requireClient().from('services').insert(input);
  if (error) throw fromPostgrestError(error);
}

export async function updateService(id: string, input: Partial<ServiceInput>): Promise<void> {
  const { error } = await requireClient().from('services').update(input).eq('id', id);
  if (error) throw fromPostgrestError(error);
}

/** Grava a ordem de exibição: o serviço na posição i recebe sort_order = i. */
export async function reorderServices(orderedIds: string[]): Promise<void> {
  const client = requireClient();
  const results = await Promise.all(
    orderedIds.map((id, i) => client.from('services').update({ sort_order: i }).eq('id', id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw fromPostgrestError(failed.error);
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Envia a foto para o bucket público "service-images" e devolve o caminho a gravar em image_path. */
export async function uploadServiceImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) throw new Error('Use uma imagem JPG, PNG ou WebP.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('A imagem deve ter no máximo 5 MB.');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await requireClient().storage.from('service-images').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error('Não foi possível enviar a imagem.');
  return path;
}
