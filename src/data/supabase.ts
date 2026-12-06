import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
// Usa el JWT del usuario y sus cookies para que las consultas respeten RLS, sin clave administrativa.
export async function supabase() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key)
        throw new Error('CONFIG');
    const jar = await cookies();
    return createServerClient(url, key, { cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }, cookies: { getAll: () => jar.getAll(), setAll: values => {
                try {
                    values.forEach(({ name, value, options }) => jar.set(name, value, options));
                }
                catch { /* Las rutas de autenticación escriben cookies. */
                }
            } } });
}
