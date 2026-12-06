import { NextRequest } from 'next/server';
import { entities, type Entity } from '@/types/models';
import { save, remove, get } from '@/services/records';
import { respond, origin, body } from '@/services/http';
import { AppError } from '@/auth/session';
export const runtime = 'nodejs';
type Context = {
    params: Promise<{
        entity: string;
        id: string;
    }>;
};
async function params(context: Context) {
    const p = await context.params;
    if (!entities.includes(p.entity as Entity))
        throw new AppError(404, 'Recurso no encontrado.');
    return { ...p, entity: p.entity as Entity };
}
// Resuelve entidad y clave antes de delegar; el servicio aplica permisos y restricciones de borrado.
export async function GET(request: NextRequest, context: Context) {
    return respond(async () => {
        const p = await params(context);
        return get(p.entity, p.id);
    });
}
export async function PUT(request: NextRequest, context: Context) {
    return respond(async () => {
        origin(request);
        const p = await params(context);
        return save(p.entity, await body(request), p.id);
    });
}
export async function DELETE(request: NextRequest, context: Context) {
    return respond(async () => {
        origin(request);
        const p = await params(context);
        await remove(p.entity, p.id);
        return { ok: true };
    });
}
