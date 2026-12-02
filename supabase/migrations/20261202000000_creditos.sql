-- =====================================================================
-- Wairua Consentimiento — créditos prepago, tarifas y registro de uso
-- Los usuarios ya existen en auth.users (plataforma Wairua).
-- Importes en céntimos de euro (enteros) para evitar errores de redondeo.
-- No se guarda ningún dato del paciente ni del titular.
-- =====================================================================

-- Saldo por usuario
create table if not exists public.monederos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  saldo_centimos integer not null default 0 check (saldo_centimos >= 0),
  actualizado timestamptz not null default now()
);

-- Libro de movimientos (inmutable: solo se inserta)
create table if not exists public.movimientos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('recarga', 'cargo', 'devolucion', 'ajuste')),
  importe_centimos integer not null,            -- positivo suma, negativo resta
  saldo_tras_centimos integer not null,
  servicio text,                                -- p. ej. revision_ia, traduccion
  referencia text,                              -- referencia del consentimiento (CI-…)
  stripe_session_id text unique,                -- idempotencia de las recargas
  creado timestamptz not null default now()
);
create index if not exists movimientos_user_idx on public.movimientos (user_id, creado desc);

-- Tarifas configurables sin tocar código
create table if not exists public.tarifas (
  servicio text primary key,
  descripcion text not null,
  precio_centimos integer not null check (precio_centimos >= 0),
  activo boolean not null default true
);
insert into public.tarifas (servicio, descripcion, precio_centimos) values
  ('revision_ia', 'Lectura del historial: ASA propuesto, riesgos particulares y omisiones', 10),
  ('traduccion', 'Traducción completa del consentimiento (incluidas las fichas de procedimiento) a un idioma distinto del español', 5)
on conflict (servicio) do nothing;

-- Datos de la clínica (para sincronizar entre dispositivos; el logo va en Storage)
create table if not exists public.clinicas (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,     -- nombre, CIF, dirección, veterinarios…
  logo_path text,
  actualizado timestamptz not null default now()
);
create unique index if not exists clinicas_owner_idx on public.clinicas (owner);

-- Registro de uso de la IA (trazabilidad, sin datos clínicos)
create table if not exists public.uso_ia (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  referencia text,
  modelo text,
  tokens_entrada integer,
  tokens_salida integer,
  idioma text,
  ok boolean not null,
  error text,
  creado timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- RLS: cada usuario ve lo suyo. Las escrituras de saldo solo van por las
-- funciones de abajo, que ejecutan las Edge Functions con la service role.
-- ---------------------------------------------------------------------
alter table public.monederos enable row level security;
alter table public.movimientos enable row level security;
alter table public.tarifas enable row level security;
alter table public.clinicas enable row level security;
alter table public.uso_ia enable row level security;

create policy "ver mi monedero" on public.monederos for select using (auth.uid() = user_id);
create policy "ver mis movimientos" on public.movimientos for select using (auth.uid() = user_id);
create policy "ver tarifas" on public.tarifas for select using (true);
create policy "mi clínica: leer" on public.clinicas for select using (auth.uid() = owner);
create policy "mi clínica: crear" on public.clinicas for insert with check (auth.uid() = owner);
create policy "mi clínica: editar" on public.clinicas for update using (auth.uid() = owner) with check (auth.uid() = owner);
create policy "ver mi uso" on public.uso_ia for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Operaciones atómicas
-- ---------------------------------------------------------------------

-- Cobra un servicio. Falla con 'saldo_insuficiente' si no llega.
create or replace function public.cobrar(p_user uuid, p_servicios text[], p_referencia text)
returns table (movimiento_id bigint, cobrado_centimos integer, saldo_centimos integer)
language plpgsql security definer set search_path = public as $$
declare
  v_precio integer;
  v_saldo integer;
  v_id bigint;
begin
  select coalesce(sum(precio_centimos), 0) into v_precio
    from tarifas where servicio = any(p_servicios) and activo;

  insert into monederos (user_id) values (p_user) on conflict (user_id) do nothing;

  update monederos set saldo_centimos = saldo_centimos - v_precio, actualizado = now()
    where user_id = p_user and saldo_centimos >= v_precio
    returning monederos.saldo_centimos into v_saldo;

  if v_saldo is null then
    raise exception 'saldo_insuficiente' using errcode = 'P0001';
  end if;

  insert into movimientos (user_id, tipo, importe_centimos, saldo_tras_centimos, servicio, referencia)
    values (p_user, 'cargo', -v_precio, v_saldo, array_to_string(p_servicios, '+'), p_referencia)
    returning id into v_id;

  return query select v_id, v_precio, v_saldo;
end $$;

-- Devuelve un cargo (si la IA falla después de cobrar).
create or replace function public.devolver(p_movimiento bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  m movimientos;
  v_saldo integer;
begin
  select * into m from movimientos where id = p_movimiento and tipo = 'cargo';
  if not found then raise exception 'cargo_no_encontrado'; end if;
  if exists (select 1 from movimientos where tipo = 'devolucion' and referencia = 'mov:' || p_movimiento) then
    select saldo_centimos into v_saldo from monederos where user_id = m.user_id;
    return v_saldo;
  end if;
  update monederos set saldo_centimos = saldo_centimos - m.importe_centimos, actualizado = now()
    where user_id = m.user_id returning saldo_centimos into v_saldo;
  insert into movimientos (user_id, tipo, importe_centimos, saldo_tras_centimos, servicio, referencia)
    values (m.user_id, 'devolucion', -m.importe_centimos, v_saldo, m.servicio, 'mov:' || p_movimiento);
  return v_saldo;
end $$;

-- Abona una recarga de Stripe. Idempotente por stripe_session_id.
create or replace function public.abonar(p_user uuid, p_importe integer, p_stripe_session text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_saldo integer;
begin
  if exists (select 1 from movimientos where stripe_session_id = p_stripe_session) then
    select saldo_centimos into v_saldo from monederos where user_id = p_user;
    return v_saldo;
  end if;
  insert into monederos (user_id) values (p_user) on conflict (user_id) do nothing;
  update monederos set saldo_centimos = saldo_centimos + p_importe, actualizado = now()
    where user_id = p_user returning saldo_centimos into v_saldo;
  insert into movimientos (user_id, tipo, importe_centimos, saldo_tras_centimos, servicio, stripe_session_id)
    values (p_user, 'recarga', p_importe, v_saldo, 'stripe', p_stripe_session);
  return v_saldo;
end $$;

-- Solo la service role (Edge Functions) puede mover saldo.
revoke all on function public.cobrar(uuid, text[], text) from public, anon, authenticated;
revoke all on function public.devolver(bigint) from public, anon, authenticated;
revoke all on function public.abonar(uuid, integer, text) from public, anon, authenticated;
