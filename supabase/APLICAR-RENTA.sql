-- ============================================================
-- D-101: aplicar TODO de una vez en Supabase > SQL Editor
-- Proyecto: conta-niif (wgswmvshhddaqtwmkprp)
-- Este script SOLO crea el schema renta. No toca public ni cruce.
-- ============================================================

-- ============================================================================
-- Cierre Fiscal y Borrador de Renta (D-101)
-- Schema independiente dentro del proyecto compartido de Supabase.
--
-- IMPORTANTE:
--   * Este archivo NO modifica el schema public.
--   * NO modifica las tablas de Conta-NIIF ni el schema cruce (IVA).
--   * Solo crea objetos dentro del schema renta.
-- ============================================================================

create schema if not exists renta;

revoke all on schema renta from public;
grant usage on schema renta to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Planes comerciales (idénticos a Cruce de XML y Declaración 150)
-- ----------------------------------------------------------------------------
create table if not exists renta.planes (
	codigo text primary key,
	nombre text not null,
	limite_empresas integer,
	precio_usd numeric(10, 2) not null,
	activo boolean not null default true
);

insert into renta.planes (codigo, nombre, limite_empresas, precio_usd)
values
	('basic', 'Básico', 10, 19.00),
	('pro', 'Profesional', 50, 49.00),
	('enterprise', 'Enterprise', null, 129.00),
	('suite', 'Suite Completa', null, 249.00)
on conflict (codigo) do nothing;

-- ----------------------------------------------------------------------------
-- Perfil de cada usuario dentro de D-101
-- ----------------------------------------------------------------------------
create table if not exists renta.perfiles (
	id uuid primary key references auth.users (id) on delete cascade,
	nombre text,
	email text,
	-- Plan activo. Solo lo cambia el administrador (service_role) al confirmar pago.
	plan text not null default 'basic' references renta.planes (codigo),
	-- Plan que el usuario solicitó al registrarse. No otorga límites por sí solo.
	plan_solicitado text not null default 'basic' references renta.planes (codigo),
	activo boolean not null default true,
	creado_en timestamptz not null default now(),
	actualizado_en timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Empresas o clientes del contador
-- ----------------------------------------------------------------------------
create table if not exists renta.empresas (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid not null references auth.users (id) on delete cascade,
	nombre text not null,
	cedula text not null,
	creado_en timestamptz not null default now(),
	constraint empresas_nombre_no_vacio check (length(btrim(nombre)) > 0),
	constraint empresas_cedula_no_vacia check (length(btrim(cedula)) > 0),
	constraint empresas_usuario_cedula_unique unique (usuario_id, cedula)
);

-- ----------------------------------------------------------------------------
-- Borradores D-101 guardados
-- ----------------------------------------------------------------------------
create table if not exists renta.declaraciones (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid not null references auth.users (id) on delete cascade,
	empresa_id uuid,
	empresa_nombre text not null,
	cedula text not null,
	periodo text not null,
	tipo_contribuyente text not null default 'sociedad',
	numero_declaracion text,
	-- Entradas y casillas del borrador, tal como las dejó el contador.
	datos jsonb not null default '{}'::jsonb,
	total_activo numeric(14, 2) not null default 0,
	total_pasivo numeric(14, 2) not null default 0,
	capital_neto numeric(14, 2) not null default 0,
	renta_bruta numeric(14, 2) not null default 0,
	renta_neta numeric(14, 2) not null default 0,
	impuesto_determinado numeric(14, 2) not null default 0,
	total_deuda numeric(14, 2) not null default 0,
	estado text not null default 'borrador',
	validado_por text,
	colegiado text,
	validado_en timestamptz,
	creado_en timestamptz not null default now(),
	actualizado_en timestamptz not null default now(),
	constraint declaraciones_periodo_formato check (periodo ~ '^\d{4}$'),
	constraint declaraciones_tipo_valido check (tipo_contribuyente in ('sociedad', 'persona')),
	constraint declaraciones_estado_valido check (estado in ('borrador', 'validado', 'exportado')),
	constraint declaraciones_empresa_fk foreign key (empresa_id)
		references renta.empresas (id) on delete set null,
	constraint declaraciones_id_usuario_unique unique (id, usuario_id)
);

-- ----------------------------------------------------------------------------
-- Índices
-- ----------------------------------------------------------------------------
create index if not exists empresas_usuario_idx on renta.empresas (usuario_id);
create index if not exists declaraciones_usuario_periodo_idx on renta.declaraciones (usuario_id, periodo desc);
create index if not exists declaraciones_empresa_idx on renta.declaraciones (empresa_id);

-- ----------------------------------------------------------------------------
-- Seguridad por fila (RLS)
-- ----------------------------------------------------------------------------
alter table renta.planes enable row level security;
alter table renta.perfiles enable row level security;
alter table renta.empresas enable row level security;
alter table renta.declaraciones enable row level security;

-- Planes: lectura para todos.
drop policy if exists planes_select on renta.planes;
create policy planes_select on renta.planes
	for select to anon, authenticated
	using (true);

-- Perfiles: cada usuario ve y edita solo el suyo.
drop policy if exists perfiles_select_own on renta.perfiles;
create policy perfiles_select_own on renta.perfiles
	for select to authenticated
	using (id = auth.uid());

drop policy if exists perfiles_insert_own on renta.perfiles;
create policy perfiles_insert_own on renta.perfiles
	for insert to authenticated
	with check (id = auth.uid());

drop policy if exists perfiles_update_own on renta.perfiles;
create policy perfiles_update_own on renta.perfiles
	for update to authenticated
	using (id = auth.uid())
	with check (id = auth.uid());

-- Empresas: solo las del usuario.
drop policy if exists empresas_all_own on renta.empresas;
create policy empresas_all_own on renta.empresas
	for all to authenticated
	using (usuario_id = auth.uid())
	with check (usuario_id = auth.uid());

-- Declaraciones: solo las del usuario.
drop policy if exists declaraciones_all_own on renta.declaraciones;
create policy declaraciones_all_own on renta.declaraciones
	for all to authenticated
	using (usuario_id = auth.uid())
	with check (usuario_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Permisos de tablas
-- ----------------------------------------------------------------------------
grant select on renta.planes to anon, authenticated;
grant select on renta.perfiles to authenticated;
grant select, insert, update, delete on renta.empresas to authenticated;
grant select, insert, update, delete on renta.declaraciones to authenticated;

-- El usuario puede crear su perfil y editar sus datos, pero NO puede
-- cambiarse el plan ni activarse a sí mismo.
grant insert (id, nombre, email, plan_solicitado) on renta.perfiles to authenticated;
grant update (nombre, email, plan_solicitado, actualizado_en) on renta.perfiles to authenticated;

-- service_role se usa solo desde el servidor (nunca en el navegador).
grant usage on schema renta to service_role;
grant all on all tables in schema renta to service_role;

-- ============================================================================
-- Cierre Fiscal y Borrador de Renta (D-101)
-- Planes, límite de empresas y activación de plan para pagos.
--
-- Este archivo NO toca el schema public ni las tablas de Conta-NIIF.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Límite de empresas según el plan del usuario
-- ----------------------------------------------------------------------------
create or replace function renta.verificar_limite_empresas()
returns trigger
language plpgsql
security definer
set search_path = renta, pg_temp
as $$
declare
	v_limite integer;
	v_total integer;
begin
	select pl.limite_empresas
		into v_limite
		from renta.perfiles p
		join renta.planes pl on pl.codigo = p.plan
	 where p.id = new.usuario_id;

	-- Si todavía no existe el perfil, se aplica el límite del plan Básico.
	if not found then
		select limite_empresas into v_limite from renta.planes where codigo = 'basic';
	end if;

	-- NULL significa ilimitado.
	if v_limite is null then
		return new;
	end if;

	select count(*)
		into v_total
		from renta.empresas
	 where usuario_id = new.usuario_id;

	if v_total >= v_limite then
		raise exception 'Límite de empresas del plan alcanzado (% de %)', v_total, v_limite
			using errcode = 'check_violation';
	end if;

	return new;
end;
$$;

drop trigger if exists empresas_limite_plan on renta.empresas;
create trigger empresas_limite_plan
	before insert on renta.empresas
	for each row execute function renta.verificar_limite_empresas();

revoke all on function renta.verificar_limite_empresas() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- Activación de plan (la usarán la pasarela de pago y el administrador)
-- ----------------------------------------------------------------------------
create or replace function renta.activar_plan(
	p_usuario uuid,
	p_plan text,
	p_activo boolean default true
)
returns void
language plpgsql
security definer
set search_path = renta, pg_temp
as $$
begin
	if not exists (select 1 from renta.planes where codigo = p_plan) then
		raise exception 'Plan desconocido: %', p_plan;
	end if;

	update renta.perfiles
		 set plan = p_plan,
			 activo = p_activo,
			 actualizado_en = now()
	 where id = p_usuario;

	if not found then
		raise exception 'No existe el perfil %', p_usuario;
	end if;
end;
$$;

revoke all on function renta.activar_plan(uuid, text, boolean) from public, anon, authenticated;
grant execute on function renta.activar_plan(uuid, text, boolean) to service_role;

-- Variante por correo, para pasarelas que solo envían el email del cliente.
create or replace function renta.activar_plan_por_email(
	p_email text,
	p_plan text,
	p_activo boolean default true
)
returns void
language plpgsql
security definer
set search_path = renta, pg_temp
as $$
declare
	v_id uuid;
begin
	select id into v_id
		from renta.perfiles
	 where lower(email) = lower(p_email)
	 limit 1;

	if v_id is null then
		raise exception 'No existe un perfil con el correo %', p_email;
	end if;

	perform renta.activar_plan(v_id, p_plan, p_activo);
end;
$$;

revoke all on function renta.activar_plan_por_email(text, text, boolean) from public, anon, authenticated;
grant execute on function renta.activar_plan_por_email(text, text, boolean) to service_role;
