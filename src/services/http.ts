import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from '@/auth/session';
import { originAllowed } from '@/domain/request-origin.mjs';
const headers = { 'Cache-Control': 'private, no-store' };
// Solo las mutaciones del mismo origen pueden usar las cookies de la sesión.
export function origin(request: NextRequest) {
    if (request.method !== 'GET' && !originAllowed(request.headers.get('origin'), request.headers.get('host'), request.nextUrl.protocol))
        throw new AppError(403, 'Origen de solicitud no autorizado.');
}
// Lee como flujo y corta a 64 KiB antes de interpretar JSON para limitar memoria y abuso.
export async function body(request: NextRequest) {
    const limit = 65536, reader = request.body?.getReader();
    if (!reader)
        throw new AppError(400, 'JSON inválido.');
    let size = 0;
    const chunks: Uint8Array[] = [];
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            size += value.byteLength;
            if (size > limit) {
                await reader.cancel();
                throw new AppError(413, 'El formulario excede el límite permitido.');
            }
            chunks.push(value);
        }
    }
    finally {
        reader.releaseLock();
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }
    catch {
        throw new AppError(400, 'JSON inválido.');
    }
}
// Centraliza respuestas privadas y evita enviar errores internos o secretos al navegador.
export async function respond(action: () => Promise<unknown>) {
    try {
        return NextResponse.json(await action(), { headers });
    }
    catch (error) {
        if (error instanceof ZodError)
            return NextResponse.json({ error: error.issues.map(i => i.path.join('.') + ': ' + i.message).join('; ') }, { status: 400, headers });
        if (error instanceof AppError)
            return NextResponse.json({ error: error.message }, { status: error.status, headers });
        return NextResponse.json({ error: 'Servicio no disponible. Revisa la configuración y conectividad de las bases de datos.' }, { status: 503, headers });
    }
}
