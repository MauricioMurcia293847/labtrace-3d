import { NextRequest } from 'next/server';
import { dossier } from '@/services/records';
import { respond } from '@/services/http';
export const runtime = 'nodejs';
// El expediente mantiene la misma autorización que los listados, aunque se acceda por URL directa.
export async function GET(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    return respond(async () => dossier((await params).id));
}
