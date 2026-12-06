import 'server-only';
import { supabase } from '@/data/supabase';
import { authFailureStatus } from '@/domain/auth-errors.mjs';
export class AppError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}
// Verifica el usuario con Auth y consulta la autorización en SQL; un fallo nunca concede acceso.
export async function session() {
    const db = await supabase();
    const { data, error } = await db.auth.getUser();
    if (error || !data.user) {
        const status = authFailureStatus(error);
        throw new AppError(status, status === 503 ? 'Supabase no está disponible. No se puede verificar la sesión.' : 'Inicia sesión con una cuenta autorizada.');
    }
    const { data: allowed, error: denied } = await db.rpc('es_autorizado');
    if (denied)
        throw new AppError(503, 'No se pudieron verificar los permisos en Supabase.');
    if (!allowed)
        throw new AppError(403, 'Esta cuenta no está autorizada.');
    return { db, user: data.user };
}
