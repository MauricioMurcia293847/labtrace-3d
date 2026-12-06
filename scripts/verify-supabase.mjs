// Comprueba sesión y autorización con un cliente independiente; los errores se reducen a etiquetas seguras.
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
const env = parseEnv(readFileSync('.env.local', 'utf8'));
if (!env.SEED_EMAIL || !env.SEED_PASSWORD) {
    console.log('PENDIENTE: configura temporalmente SEED_EMAIL y SEED_PASSWORD de la cuenta DEMO en .env.local.');
    process.exit(1);
}
if (!env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('https://') || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    console.log('CONFIGURACION_PUBLICA_INVALIDA');
    process.exit(1);
}
const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
try {
    const { error } = await client.auth.signInWithPassword({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
    if (error)
        throw new Error('AUTH_NO_VERIFICADA');
    const { data: allowed, error: rpcError } = await client.rpc('es_autorizado');
    if (rpcError || allowed !== true)
        throw new Error('CUENTA_NO_AUTORIZADA_O_RPC_PENDIENTE');
    const report = { sesion_real: true, cuenta_autorizada: true, lecturas: {} };
    for (const table of ['laboratorios', 'equipos']) {
        const { count, error } = await client.from(table).select('id', { count: 'exact', head: true });
        if (error)
            throw new Error('LECTURA_AUTENTICADA_NO_VERIFICADA');
        report.lecturas[table] = { ok: true, registros: count };
    }
    console.log(JSON.stringify(report, null, 2));
    console.log('Lecturas reales verificadas. Esto no acredita CRUD ni RLS con una segunda cuenta no autorizada.');
}
catch (error) {
    console.log(error instanceof Error && ['AUTH_NO_VERIFICADA', 'CUENTA_NO_AUTORIZADA_O_RPC_PENDIENTE', 'LECTURA_AUTENTICADA_NO_VERIFICADA'].includes(error.message) ? error.message : 'SERVICIO_NO_DISPONIBLE');
    process.exitCode = 1;
}
finally {
    await client.auth.signOut().catch(() => { });
}
