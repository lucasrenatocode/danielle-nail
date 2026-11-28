-- =============================================================================
-- Danielle Oliveira — Nail Designer
-- Migration 1/3: schema (tabelas, restrições e índices)
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- profiles: usuários administrativos. Só existe linha para quem pode administrar.
-- Não há cadastro público: o usuário é criado no Supabase Auth e a linha é
-- inserida manualmente (ver README).
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null default 'admin' check (role in ('admin')),
  full_name   text,
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- services: procedimentos. Preços e duração são opcionais até serem cadastrados.
-- -----------------------------------------------------------------------------
create table public.services (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(btrim(name)) between 2 and 120),
  description        text check (description is null or char_length(description) <= 1000),
  application_price  numeric(10, 2) check (application_price is null or application_price >= 0),
  maintenance_price  numeric(10, 2) check (maintenance_price is null or maintenance_price >= 0),
  duration_minutes   integer check (duration_minutes is null or duration_minutes between 15 and 600),
  image_path         text check (image_path is null or char_length(image_path) <= 500),
  active             boolean not null default true,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- business_settings: linha única. Dias e horários começam VAZIOS de propósito:
-- enquanto a Danielle não configurar, nenhum horário é oferecido.
-- -----------------------------------------------------------------------------
create table public.business_settings (
  id                      boolean primary key default true check (id),
  business_name           text not null default 'Danielle Oliveira — Nail Designer',
  max_daily_appointments  integer not null default 5 check (max_daily_appointments between 1 and 5),
  opening_time            time,
  closing_time            time,
  business_days           smallint[] not null default '{}'
                          check (business_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  slot_step_minutes       integer not null default 30 check (slot_step_minutes between 5 and 240),
  buffer_minutes          integer not null default 0 check (buffer_minutes between 0 and 240),
  min_notice_minutes      integer not null default 0 check (min_notice_minutes between 0 and 10080),
  booking_horizon_days    integer not null default 60 check (booking_horizon_days between 1 and 365),
  timezone                text not null default 'America/Recife',
  updated_at              timestamptz not null default now(),
  constraint business_hours_order check (
    opening_time is null or closing_time is null or closing_time > opening_time
  )
);

insert into public.business_settings (id) values (true);

-- -----------------------------------------------------------------------------
-- blocked_dates / blocked_times
-- -----------------------------------------------------------------------------
create table public.blocked_dates (
  id            uuid primary key default gen_random_uuid(),
  blocked_date  date not null unique,
  reason        text check (reason is null or char_length(reason) <= 200),
  created_at    timestamptz not null default now()
);

create table public.blocked_times (
  id            uuid primary key default gen_random_uuid(),
  blocked_date  date not null,
  start_time    time not null,
  end_time      time not null,
  reason        text check (reason is null or char_length(reason) <= 200),
  created_at    timestamptz not null default now(),
  constraint blocked_time_order check (end_time > start_time)
);
create index blocked_times_date_idx on public.blocked_times (blocked_date);

-- -----------------------------------------------------------------------------
-- appointments
-- customer_phone guarda apenas dígitos nacionais (DDD + número, 10 ou 11).
-- -----------------------------------------------------------------------------
create table public.appointments (
  id                uuid primary key default gen_random_uuid(),
  customer_name     text not null check (char_length(btrim(customer_name)) between 3 and 120),
  customer_phone    text not null check (customer_phone ~ '^[0-9]{10,11}$'),
  service_id        uuid not null references public.services (id) on delete restrict,
  appointment_date  date not null,
  start_time        time not null,
  end_time          time not null,
  status            text not null default 'pending'
                    check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint appointment_time_order check (end_time > start_time),

  -- Duas clientes no mesmo horário: bloqueado pelo próprio banco, mesmo sem a função.
  constraint appointments_no_overlap exclude using gist (
    tsrange(appointment_date + start_time, appointment_date + end_time, '[)') with &&
  ) where (status <> 'cancelled')
);

-- Agendamento duplicado: mesma cliente (telefone) no mesmo dia.
create unique index appointments_one_per_phone_per_day
  on public.appointments (appointment_date, customer_phone)
  where status <> 'cancelled';

create index appointments_date_idx   on public.appointments (appointment_date, start_time);
create index appointments_status_idx on public.appointments (status);

-- -----------------------------------------------------------------------------
-- rate_limits: janelas fixas para os endpoints públicos (chave = hash, nunca IP puro).
-- -----------------------------------------------------------------------------
create table public.rate_limits (
  key           text not null,
  window_start  timestamptz not null,
  hits          integer not null default 1,
  primary key (key, window_start)
);

-- -----------------------------------------------------------------------------
-- updated_at automático
-- -----------------------------------------------------------------------------
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger services_touch before update on public.services
  for each row execute function public.touch_updated_at();
create trigger business_settings_touch before update on public.business_settings
  for each row execute function public.touch_updated_at();
create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();
