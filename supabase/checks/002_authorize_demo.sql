-- La autorización se vincula al UUID existente de Auth; no crea usuarios ni cambia contraseñas.
-- Ejecutar solo tras crear y confirmar la cuenta DEMO desde Authentication > Users.
-- Editar SOLO el valor null de la declaración cuenta; no usar reemplazo global.
-- Ejemplo de forma: cuenta uuid := 'UUID-REAL-DE-AUTH'; (no copiar este marcador).
-- No introducir contraseñas en SQL, chat ni repositorio.
begin;
do $$
declare
 cuenta uuid := null; -- ÚNICO lugar que debe editarse con el User UID.
begin
 if cuenta is null then
  raise exception 'Asigna el User UID real únicamente en la declaración cuenta.';
 end if;
 if not exists(select 1 from auth.users where id=cuenta and email_confirmed_at is not null) then
  raise exception 'La cuenta debe existir en Supabase Auth y tener correo confirmado.';
 end if;
 insert into public.cuentas_autorizadas(usuario_id) values(cuenta) on conflict do nothing;
end;
$$;
commit;
