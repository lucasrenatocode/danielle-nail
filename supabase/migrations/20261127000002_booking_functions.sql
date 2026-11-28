-- =============================================================================
-- Migration 2/3: regras de disponibilidade e reserva (todas no servidor)
--
-- Garantias:
--  * a reserva roda em UMA transação, protegida por advisory lock por dia;
--  * o limite diário (máx. 5) é conferido dentro do lock — não há corrida;
--  * o próprio banco rejeita horários sobrepostos (exclusion constraint);
--  * o frontend nunca decide disponibilidade: ele só pergunta.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- is_admin(): usada pelas policies de RLS e pelas funções administrativas.
-- -----------------------------------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- Normalização de telefone brasileiro: devolve só os dígitos nacionais (10 ou 11)
-- ou NULL quando inválido.
-- -----------------------------------------------------------------------------
create function public.normalize_br_phone(p_phone text) returns text
language plpgsql immutable as $$
declare
  d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(d) in (12, 13) and left(d, 2) = '55' then
    d := substr(d, 3);
  end if;
  if length(d) = 11 and substr(d, 3, 1) = '9' then
    return d;
  elsif length(d) = 10 and substr(d, 3, 1) between '2' and '5' then
    return d;
  end if;
  return null;
end;
$$;

-- -----------------------------------------------------------------------------
-- _compute_slots: horários de INÍCIO possíveis para um serviço em uma data.
-- Interna: ninguém de fora a chama diretamente (ver grants na migration 3).
-- p_exclude_id permite reagendar sem conflitar consigo mesmo.
-- -----------------------------------------------------------------------------
create function public._compute_slots(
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

  dur     := make_interval(mins => svc.duration_minutes);
  buf     := make_interval(mins => s.buffer_minutes);
  v_start := p_date + s.opening_time;
  v_close := p_date + s.closing_time;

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
end;
$$;

-- -----------------------------------------------------------------------------
-- Consultas públicas (chamadas apenas pela Edge Function, com service_role)
-- -----------------------------------------------------------------------------
create function public.get_booking_window() returns table (
  today_local   date,
  horizon_end   date,
  configured    boolean
)
language sql stable security definer set search_path = public as $$
  select (now() at time zone s.timezone)::date,
         (now() at time zone s.timezone)::date + s.booking_horizon_days,
         (s.opening_time is not null and s.closing_time is not null
          and coalesce(array_length(s.business_days, 1), 0) > 0)
    from public.business_settings s where s.id;
$$;

create function public.get_available_dates(
  p_service_id uuid,
  p_from       date,
  p_to         date
) returns setof date
language plpgsql stable security definer set search_path = public as $$
declare
  d date;
begin
  if p_from is null or p_to is null or p_to < p_from then return; end if;
  if p_to - p_from > 62 then p_to := p_from + 62; end if;
  for d in select g::date from generate_series(p_from, p_to, interval '1 day') g loop
    if exists (select 1 from public._compute_slots(p_service_id, d)) then
      return next d;
    end if;
  end loop;
end;
$$;

create function public.get_available_slots(p_service_id uuid, p_date date)
returns setof time
language sql stable security definer set search_path = public as $$
  select * from public._compute_slots(p_service_id, p_date);
$$;

-- -----------------------------------------------------------------------------
-- book_appointment: a reserva pública. Chamada somente pela Edge Function.
-- Erros de negócio usam mensagens estáveis (slot_unavailable, daily_limit, ...).
-- -----------------------------------------------------------------------------
create function public.book_appointment(
  p_service_id uuid,
  p_date       date,
  p_start      time,
  p_name       text,
  p_phone      text
) returns table (
  id               uuid,
  appointment_date date,
  start_time       time,
  end_time         time,
  service_name     text,
  status           text
)
language plpgsql security definer set search_path = public as $$
declare
  s        public.business_settings;
  svc      public.services;
  v_name   text := btrim(coalesce(p_name, ''));
  v_phone  text := public.normalize_br_phone(p_phone);
  v_end    time;
  v_id     uuid;
begin
  if char_length(v_name) < 3 or char_length(v_name) > 120 or v_name !~ '\s' then
    raise exception 'invalid_name';
  end if;
  if v_phone is null then
    raise exception 'invalid_phone';
  end if;
  if p_date is null or p_start is null then
    raise exception 'invalid_slot';
  end if;

  select * into s from public.business_settings where business_settings.id;
  if not found
     or s.opening_time is null or s.closing_time is null
     or coalesce(array_length(s.business_days, 1), 0) = 0 then
    raise exception 'not_configured';
  end if;

  select * into svc from public.services sv
   where sv.id = p_service_id and sv.active and sv.duration_minutes is not null;
  if not found then
    raise exception 'service_unavailable';
  end if;

  -- Serializa TODAS as reservas do mesmo dia. Liberado ao fim da transação.
  perform pg_advisory_xact_lock(hashtextextended('appointments:' || p_date::text, 0));

  if (select count(*) from public.appointments a
       where a.appointment_date = p_date and a.status <> 'cancelled') >= s.max_daily_appointments then
    raise exception 'daily_limit';
  end if;

  if exists (select 1 from public.appointments a
              where a.appointment_date = p_date
                and a.customer_phone = v_phone
                and a.status <> 'cancelled') then
    raise exception 'duplicate_booking';
  end if;

  if not exists (select 1 from public._compute_slots(p_service_id, p_date) t where t = p_start) then
    raise exception 'slot_unavailable';
  end if;

  v_end := (p_date + p_start + make_interval(mins => svc.duration_minutes))::time;

  begin
    insert into public.appointments as ap
      (customer_name, customer_phone, service_id, appointment_date, start_time, end_time)
    values (v_name, v_phone, p_service_id, p_date, p_start, v_end)
    returning ap.id into v_id;
  exception
    when exclusion_violation or unique_violation then
      raise exception 'slot_unavailable';
  end;

  return query
    select ap.id, ap.appointment_date, ap.start_time, ap.end_time, svc.name, ap.status
      from public.appointments ap where ap.id = v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Funções administrativas (verificam is_admin() — autorização real no servidor)
-- -----------------------------------------------------------------------------
create function public.admin_available_slots(
  p_service_id uuid,
  p_date       date,
  p_exclude_id uuid default null
) returns setof time
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query select * from public._compute_slots(p_service_id, p_date, p_exclude_id);
end;
$$;

create function public.admin_reschedule_appointment(
  p_id    uuid,
  p_date  date,
  p_start time
) returns public.appointments
language plpgsql security definer set search_path = public as $$
declare
  s     public.business_settings;
  ap    public.appointments;
  svc   public.services;
  v_end time;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into s from public.business_settings where business_settings.id;

  perform pg_advisory_xact_lock(hashtextextended('appointments:' || p_date::text, 0));

  select * into ap from public.appointments where appointments.id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if ap.status not in ('pending', 'confirmed') then raise exception 'not_reschedulable'; end if;

  select * into svc from public.services where services.id = ap.service_id;
  if svc.duration_minutes is null then raise exception 'service_unavailable'; end if;

  if p_date <> ap.appointment_date then
    if (select count(*) from public.appointments a
         where a.appointment_date = p_date and a.status <> 'cancelled'
           and a.id <> p_id) >= s.max_daily_appointments then
      raise exception 'daily_limit';
    end if;
    if exists (select 1 from public.appointments a
                where a.appointment_date = p_date and a.customer_phone = ap.customer_phone
                  and a.status <> 'cancelled' and a.id <> p_id) then
      raise exception 'duplicate_booking';
    end if;
  end if;

  if not exists (select 1 from public._compute_slots(ap.service_id, p_date, p_id) t where t = p_start) then
    raise exception 'slot_unavailable';
  end if;

  v_end := (p_date + p_start + make_interval(mins => svc.duration_minutes))::time;

  perform set_config('app.reschedule', 'on', true);
  begin
    update public.appointments
       set appointment_date = p_date, start_time = p_start, end_time = v_end
     where appointments.id = p_id
     returning * into ap;
  exception
    when exclusion_violation or unique_violation then
      raise exception 'slot_unavailable';
  end;
  return ap;
end;
$$;

-- -----------------------------------------------------------------------------
-- Guarda de integridade: mesmo um admin usando a API direta não consegue mover
-- horários sem passar pela validação, nem reativar uma reserva cancelada
-- (reativar poderia estourar o limite diário).
-- -----------------------------------------------------------------------------
create function public.appointments_guard() returns trigger
language plpgsql as $$
begin
  if (new.appointment_date, new.start_time, new.end_time, new.service_id)
     is distinct from (old.appointment_date, old.start_time, old.end_time, old.service_id)
     and coalesce(current_setting('app.reschedule', true), '') <> 'on' then
    raise exception 'use_reschedule_function';
  end if;

  if (new.customer_name, new.customer_phone) is distinct from (old.customer_name, old.customer_phone) then
    raise exception 'customer_data_immutable';
  end if;

  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'cannot_reactivate';
  end if;

  return new;
end;
$$;

create trigger appointments_guard_trg before update on public.appointments
  for each row execute function public.appointments_guard();

-- -----------------------------------------------------------------------------
-- Rate limiting (janela fixa). Retorna TRUE se a chamada é permitida.
-- -----------------------------------------------------------------------------
create function public.rate_limit_hit(
  p_key            text,
  p_limit          integer,
  p_window_seconds integer
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- limpeza oportunista de janelas antigas
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_limit;
end;
$$;
