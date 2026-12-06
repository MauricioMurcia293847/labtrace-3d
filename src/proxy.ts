import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
// Renueva cookies antes de renderizar; la autorización final siempre se comprueba en páginas y API.
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key)
        return response;
    const client = createServerClient(url, key, { cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }, cookies: {
            getAll: () => request.cookies.getAll(),
            setAll: values => {
                values.forEach(({ name, value }) => request.cookies.set(name, value));
                response = NextResponse.next({ request });
                values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
            }
        } });
    try {
        await client.auth.getUser();
    }
    catch { /* Las páginas y endpoints verifican la sesión y fallan cerrados. */
    }
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
