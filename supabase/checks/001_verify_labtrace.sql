-- Auditoría de catálogo de solo lectura: comprueba estructura y políticas, no reemplaza las pruebas funcionales.
-- Ejecutar DESPUÉS de 001_labtrace.sql en SQL Editor del proyecto LabTrace.
-- Solo consulta catálogos. No modifica datos ni muestra credenciales.
-- Todas las filas deben devolver cumple=true.
with tablas(nombre) as (
 values ('laboratorios'),('equipos'),('cuentas_autorizadas')
), pruebas as (
 select 'RLS habilitado: '||nombre as prueba,
 coalesce((select c.relrowsecurity from pg_class c where c.oid=to_regclass('public.'||nombre)),false) as cumple from tablas
 union all
 select 'USAGE public para authenticated',has_schema_privilege('authenticated','public','USAGE')
 union all
 select 'CRUD authenticated: '||nombre||' / '||privilegio,
 coalesce(has_table_privilege('authenticated',to_regclass('public.'||nombre),privilegio),false)
 from (values ('laboratorios'),('equipos')) t(nombre)
 cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilegio)
 union all
 select 'Sin acceso anon: '||nombre||' / '||privilegio,
 not coalesce(has_table_privilege('anon',to_regclass('public.'||nombre),privilegio),false)
 from tablas cross join (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilegio)
 union all
 select 'Lista de autorización cerrada: '||privilegio,
 not coalesce(has_table_privilege('authenticated',to_regclass('public.cuentas_autorizadas'),privilegio),false)
 from (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilegio)
 union all
 select 'Sin privilegio adicional authenticated: '||nombre||' / '||privilegio,
 not coalesce(has_table_privilege('authenticated',to_regclass('public.'||nombre),privilegio),false)
 from (values ('laboratorios'),('equipos')) t(nombre)
 cross join (values ('TRUNCATE'),('REFERENCES'),('TRIGGER')) p(privilegio)
 union all
 select 'RPC es_autorizado ejecutable authenticated',
 coalesce(has_function_privilege('authenticated',to_regprocedure('public.es_autorizado()'),'EXECUTE'),false)
 union all
 select 'RPC es_autorizado no ejecutable anon',
 not coalesce(has_function_privilege('anon',to_regprocedure('public.es_autorizado()'),'EXECUTE'),false)
 union all
 select 'es_autorizado usa SECURITY DEFINER',
 coalesce((select prosecdef from pg_proc where oid=to_regprocedure('public.es_autorizado()')),false)
 union all
 select 'FK equipos-laboratorios con DELETE RESTRICT',exists(
 select 1 from pg_constraint where conrelid=to_regclass('public.equipos') and confrelid=to_regclass('public.laboratorios') and contype='f' and confdeltype='r')
 union all
 select 'Unicidad código laboratorio',exists(
 select 1 from pg_constraint where conrelid=to_regclass('public.laboratorios') and contype='u' and pg_get_constraintdef(oid)='UNIQUE (codigo)')
 union all
 select 'Unicidad equipo por laboratorio',exists(
 select 1 from pg_constraint where conrelid=to_regclass('public.equipos') and contype='u' and pg_get_constraintdef(oid)='UNIQUE (laboratorio_id, codigo)')
 union all
 select 'Política autorizada: '||nombre,exists(
 select 1 from pg_policies where schemaname='public' and tablename=nombre and policyname='acceso_autorizado' and cmd='ALL'
 and roles=array['authenticated']::name[] and qual like '%es_autorizado()%' and with_check like '%es_autorizado()%')
 from (values ('laboratorios'),('equipos')) t(nombre)
 union all
 select 'Índice: '||nombre,to_regclass('public.'||nombre) is not null
 from (values ('equipos_laboratorio_idx'),('equipos_estado_idx')) t(nombre)
 union all
 select 'Trigger updated_at: '||nombre,exists(
 select 1 from pg_trigger where tgrelid=to_regclass('public.'||nombre) and not tgisinternal and tgfoid=to_regprocedure('public.actualizar_fecha()') and tgenabled='O')
 from (values ('laboratorios'),('equipos')) t(nombre)
)
select prueba,cumple,count(*) over() as total_comprobaciones,count(*) filter(where cumple) over() as comprobaciones_correctas,bool_and(cumple) over() as todas_correctas from pruebas order by prueba;
