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
