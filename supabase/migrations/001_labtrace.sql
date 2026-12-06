-- LabTrace: aplicar completo en SQL Editor, rol postgres, solo en el proyecto nuevo.
-- Grants explícitos compatibles con Data API sin exposición automática de tablas.
begin;
grant usage on schema public to authenticated;
create table if not exists public.cuentas_autorizadas (
 usuario_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.cuentas_autorizadas enable row level security;
revoke all on public.cuentas_autorizadas from public, anon, authenticated;
-- La función consulta la lista privada sin conceder lectura directa de las cuentas autorizadas.
-- SECURITY DEFINER usa search_path vacío para evitar resolver objetos ajenos.
create or replace function public.es_autorizado() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.cuentas_autorizadas where usuario_id=(select auth.uid()));
$$;
revoke all on function public.es_autorizado() from public,anon;
grant execute on function public.es_autorizado() to authenticated;

create table if not exists public.laboratorios(
 id uuid primary key default gen_random_uuid(),
 codigo text not null unique check(length(codigo) between 1 and 200),
 nombre text not null check(length(nombre) between 1 and 200),
 edificio text not null check(length(edificio) between 1 and 200),
 descripcion text not null default '' check(length(descripcion)<=10000),
 ancho numeric not null check(ancho>0 and ancho<=100),
 largo numeric not null check(largo>0 and largo<=100),
 filas integer not null check(filas between 1 and 30),
 columnas integer not null check(columnas between 1 and 30),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.equipos(
 id uuid primary key default gen_random_uuid(),
 laboratorio_id uuid not null references public.laboratorios(id) on delete restrict,
 codigo text not null check(length(codigo) between 1 and 200),
 nombre text not null check(length(nombre) between 1 and 200),
 tipo text not null,marca text not null,modelo text not null,
 especificaciones jsonb not null default '{}'::jsonb check(jsonb_typeof(especificaciones)='object'),
 posicion_x numeric not null check(posicion_x between -50 and 50),
 posicion_z numeric not null check(posicion_z between -50 and 50),
 rotacion numeric not null default 0 check(rotacion between -360 and 360),
 estado_base text not null default 'operativo' check(estado_base in ('operativo','mantenimiento','fuera_de_servicio')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(laboratorio_id,codigo)
);
create index if not exists equipos_laboratorio_idx on public.equipos(laboratorio_id);
create index if not exists equipos_estado_idx on public.equipos(estado_base);
create or replace function public.actualizar_fecha() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now();return new;end;$$;
revoke all on function public.actualizar_fecha() from public,anon,authenticated;
drop trigger if exists laboratorios_updated on public.laboratorios;
create trigger laboratorios_updated before update on public.laboratorios for each row execute function public.actualizar_fecha();
drop trigger if exists equipos_updated on public.equipos;
create trigger equipos_updated before update on public.equipos for each row execute function public.actualizar_fecha();
-- Los grants habilitan operaciones; cada política exige además la identidad autorizada.
-- USING protege las filas existentes y WITH CHECK valida los valores que se escriben.
alter table public.laboratorios enable row level security;
alter table public.equipos enable row level security;
revoke all on public.laboratorios,public.equipos from public,anon,authenticated;
grant select,insert,update,delete on public.laboratorios,public.equipos to authenticated;
drop policy if exists acceso_autorizado on public.laboratorios;
create policy acceso_autorizado on public.laboratorios for all to authenticated using ((select public.es_autorizado())) with check ((select public.es_autorizado()));
drop policy if exists acceso_autorizado on public.equipos;
create policy acceso_autorizado on public.equipos for all to authenticated using ((select public.es_autorizado())) with check ((select public.es_autorizado()));
notify pgrst, 'reload schema';
commit;
-- Tras crear una cuenta de demostración manualmente en Auth:
-- insert into public.cuentas_autorizadas(usuario_id) values ('UUID-DE-AUTH') on conflict do nothing;
