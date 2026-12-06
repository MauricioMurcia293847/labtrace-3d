import { NextRequest } from 'next/server';
import { entities, type Entity } from '@/types/models';
import { list, save } from '@/services/records';
import { respond, origin, body } from '@/services/http';
import { AppError } from '@/auth/session';
export const runtime = 'nodejs';
function entity(value: string): Entity {
    if (!entities.includes(value as Entity))
        throw new AppError(404, 'Recurso no encontrado.');
    return value as Entity;
}
type Context = {
    params: Promise<{
        entity: string;
    }>;
};
// La lista blanca impide convertir un nombre de ruta en acceso arbitrario a tablas o colecciones.
export async function GET(request: NextRequest, context: Context) {
    return respond(async () => list(entity((await context.params).entity)));
}
// Las escrituras pasan por origen, validación y relaciones del servicio compartido.
export async function POST(request: NextRequest, context: Context) {
    return respond(async () => {
        origin(request);
        return save(entity((await context.params).entity), await body(request));
    });
}
