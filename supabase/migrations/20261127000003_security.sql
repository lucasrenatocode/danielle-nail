-- =============================================================================
-- Migration 3/3: RLS, permissões mínimas e Storage
-- =============================================================================

-- Ponto de partida: ninguém (anon/authenticated) tem nada. Depois liberamos o mínimo.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

alter table public.profiles          enable row level security;
alter table public.services          enable row level security;
alter table public.business_settings enable row level security;
alter table public.blocked_dates     enable row level security;
alter table public.blocked_times     enable row level security;
alter table public.appointments      enable row level security;
alter table public.rate_limits       enable row level security;  -- sem policies: só service_role

-- ---- profiles ---------------------------------------------------------------
grant select on public.profiles to authenticated;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

-- ---- services ---------------------------------------------------------------
-- Visitantes veem apenas serviços ativos (sem dados pessoais envolvidos).
grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;

create policy services_public_read on public.services
  for select to anon, authenticated using (active);
create policy services_admin_read on public.services
  for select to authenticated using (public.is_admin());
create policy services_admin_insert on public.services
  for insert to authenticated with check (public.is_admin());
create policy services_admin_update on public.services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy services_admin_delete on public.services
  for delete to authenticated using (public.is_admin());

-- ---- business_settings ------------------------------------------------------
grant select, update on public.business_settings to authenticated;
create policy settings_admin_read on public.business_settings
  for select to authenticated using (public.is_admin());
create policy settings_admin_update on public.business_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- blocked_dates / blocked_times -----------------------------------------
grant select, insert, delete on public.blocked_dates to authenticated;
create policy blocked_dates_admin_read on public.blocked_dates
  for select to authenticated using (public.is_admin());
create policy blocked_dates_admin_insert on public.blocked_dates
  for insert to authenticated with check (public.is_admin());
create policy blocked_dates_admin_delete on public.blocked_dates
  for delete to authenticated using (public.is_admin());

grant select, insert, delete on public.blocked_times to authenticated;
create policy blocked_times_admin_read on public.blocked_times
  for select to authenticated using (public.is_admin());
create policy blocked_times_admin_insert on public.blocked_times
  for insert to authenticated with check (public.is_admin());
create policy blocked_times_admin_delete on public.blocked_times
  for delete to authenticated using (public.is_admin());

-- ---- appointments -----------------------------------------------------------
-- Dados pessoais: só a administradora lê. Visitantes NUNCA leem nem inserem
-- diretamente; reservas entram apenas por book_appointment (service_role).
-- O UPDATE é liberado só para a coluna de status; horário muda via função.
grant select on public.appointments to authenticated;
grant update (status) on public.appointments to authenticated;
create policy appointments_admin_read on public.appointments
  for select to authenticated using (public.is_admin());
create policy appointments_admin_update on public.appointments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- funções ----------------------------------------------------------------
-- Internas e públicas: somente service_role (Edge Functions).
grant execute on function public._compute_slots(uuid, date, uuid)            to service_role;
grant execute on function public.get_booking_window()                         to service_role;
grant execute on function public.get_available_dates(uuid, date, date)        to service_role;
grant execute on function public.get_available_slots(uuid, date)              to service_role;
grant execute on function public.book_appointment(uuid, date, time, text, text) to service_role;
grant execute on function public.rate_limit_hit(text, integer, integer)       to service_role;
grant execute on function public.normalize_br_phone(text)                     to service_role;

-- Administrativas: usuários autenticados chamam; a própria função confere is_admin().
grant execute on function public.is_admin()                                              to authenticated;
grant execute on function public.admin_available_slots(uuid, date, uuid)                 to authenticated;
grant execute on function public.admin_reschedule_appointment(uuid, date, time)          to authenticated;

-- service_role precisa ler/gravar as tabelas via funções definer (já têm owner),
-- mas o rate limit e as RPCs não exigem grants de tabela adicionais.

-- ---- Storage: fotos dos serviços -------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('service-images', 'service-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy service_images_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'service-images');
create policy service_images_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'service-images' and public.is_admin());
create policy service_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'service-images' and public.is_admin())
  with check (bucket_id = 'service-images' and public.is_admin());
create policy service_images_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'service-images' and public.is_admin());
