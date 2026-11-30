-- =============================================================================
-- Migration 4: pausa diária (almoço) + limite diário configurável até 10
--
--  * break_start / break_end: pausa fixa de todos os dias. Nenhum horário é
--    oferecido dentro dela e a contagem dos horários recomeça quando ela termina
--    (ex.: abre 08:00, almoço 12:00–13:00, fecha 21:00, passo 120 → 08, 10, 13, 15, 17, 19).
--  * limite de atendimentos por dia: o teto do banco passa de 5 para 10 e o valor
--    atual passa a ser 6 (pode ser ajustado no painel).
-- Pode ser executada mais de uma vez sem efeitos colaterais.
-- =============================================================================

-- ---- limite diário -----------------------------------------------------------
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.business_settings'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%max_daily_appointments%'
  loop
    execute format('alter table public.business_settings drop constraint %I', c);
  end loop;
end $$;

alter table public.business_settings
  add constraint business_settings_max_daily_check
  check (max_daily_appointments between 1 and 10);
alter table public.business_settings alter column max_daily_appointments set default 6;
update public.business_settings set max_daily_appointments = 6 where id and max_daily_appointments < 6;

-- ---- pausa diária ------------------------------------------------------------
alter table public.business_settings
  add column if not exists break_start time,
  add column if not exists break_end   time;

alter table public.business_settings drop constraint if exists business_break_check;
alter table public.business_settings
  add constraint business_break_check check (
    (break_start is null) = (break_end is null)
    and (break_start is null or break_end > break_start)
  );

-- ---- horários: dois blocos quando há pausa ------------------------------------
create or replace function public._compute_slots(
  p_service_id uuid,
  p_date       date,
  p_exclude_id uuid default null
) returns setof time
language plpgsql stable security definer set search_path = public as $$
declare
  s          public.business_settings;
  svc        public.services;
  now_local  timestamp;
  dur        interval;
  buf        interval;
  v_start    timestamp;
  v_close    timestamp;
  seg_start  timestamp[];
  seg_end    timestamp[];
  i          int;
begin
  select * into s from public.business_settings where id;
  if not found
     or s.opening_time is null
     or s.closing_time is null
     or coalesce(array_length(s.business_days, 1), 0) = 0 then
    return;  -- agenda ainda não configurada: nada é oferecido
  end if;

  select * into svc from public.services
   where id = p_service_id and active and duration_minutes is not null;
  if not found then return; end if;

  now_local := now() at time zone s.timezone;

  if p_date < now_local::date then return; end if;
  if p_date > now_local::date + s.booking_horizon_days then return; end if;
  if not (extract(dow from p_date)::smallint = any (s.business_days)) then return; end if;
  if exists (select 1 from public.blocked_dates b where b.blocked_date = p_date) then return; end if;

  if (select count(*) from public.appointments a
       where a.appointment_date = p_date
         and a.status <> 'cancelled'
         and a.id is distinct from p_exclude_id) >= s.max_daily_appointments then
    return;
  end if;

  dur := make_interval(mins => svc.duration_minutes);
  buf := make_interval(mins => s.buffer_minutes);

  if s.break_start is null then
    seg_start := array[p_date + s.opening_time];
    seg_end   := array[p_date + s.closing_time];
  else
    seg_start := array[p_date + s.opening_time, p_date + s.break_end];
    seg_end   := array[p_date + s.break_start,   p_date + s.closing_time];
  end if;

  for i in 1 .. array_length(seg_start, 1) loop
    v_start := seg_start[i];
    v_close := seg_end[i];

    while v_start + dur <= v_close loop
      if v_start >= now_local + make_interval(mins => s.min_notice_minutes)
         and not exists (
           select 1 from public.appointments a
            where a.appointment_date = p_date
              and a.status <> 'cancelled'
              and a.id is distinct from p_exclude_id
              and (p_date + a.start_time) < v_start + dur + buf
              and (p_date + a.end_time) + buf > v_start
         )
         and not exists (
           select 1 from public.blocked_times bt
            where bt.blocked_date = p_date
              and (p_date + bt.start_time) < v_start + dur
              and (p_date + bt.end_time) > v_start
         ) then
        return next v_start::time;
      end if;
      v_start := v_start + make_interval(mins => s.slot_step_minutes);
    end loop;
  end loop;
end;
$$;
