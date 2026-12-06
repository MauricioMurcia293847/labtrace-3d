-- Ejecutar solo tras crear la cuenta desde Authentication > Users.
-- Sustituir UNA VEZ el UUID del ejemplo por el User UID real.
-- No introducir contraseñas en SQL, chat ni repositorio.
begin;
do $$
declare
 cuenta uuid := '00000000-0000-0000-0000-000000000000';
begin
 if cuenta='00000000-0000-0000-0000-000000000000'::uuid then
  raise exception 'Sustituye el UUID de ejemplo por el User UID real de la cuenta DEMO.';
 end if;
 if not exists(select 1 from auth.users where id=cuenta and email_confirmed_at is not null) then
  raise exception 'La cuenta debe existir en Supabase Auth y tener correo confirmado.';
 end if;
 insert into public.cuentas_autorizadas(usuario_id) values(cuenta) on conflict do nothing;
end;
$$;
commit;
