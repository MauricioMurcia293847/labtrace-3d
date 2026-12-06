import { NextRequest } from 'next/server';
import { loginSchema } from '@/validation/schemas';
import { supabase } from '@/data/supabase';
import { authFailureStatus } from '@/domain/auth-errors.mjs';
import { session, AppError } from '@/auth/session';
import { respond, body, origin } from '@/services/http';
export const runtime = 'nodejs';
// Delega la contraseña existente a Auth y verifica autorización antes de confirmar la sesión.
export async function POST(request: NextRequest) {
    return respond(async () => {
        origin(request);
        const input = loginSchema.parse(await body(request));
        const db = await supabase();
        const { error } = await db.auth.signInWithPassword(input);
        if (error) {
            const status = authFailureStatus(error);
            throw new AppError(status, status === 503 ? 'Supabase no está disponible. Intenta nuevamente más tarde.' : 'Correo o contraseña incorrectos.');
        }
        try {
            await session();
        }
        catch (e) {
            await db.auth.signOut();
            throw e;
        }
        return { ok: true };
    });
}
// El cierre también exige el origen local para impedir solicitudes cruzadas con cookies.
export async function DELETE(request: NextRequest) {
    return respond(async () => {
        origin(request);
        await (await supabase()).auth.signOut();
        return { ok: true };
    });
}
