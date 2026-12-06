import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { emitKeypressEvents } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
const EMAIL = 'demo@labtrace.example';
const safeCodes = new Set(['reauthentication_needed', 'reauthentication_not_valid', 'reauth_nonce_missing', 'insufficient_aal', 'mfa_verification_required', 'captcha_failed', 'weak_password', 'same_password', 'invalid_credentials', 'over_request_rate_limit', 'over_email_send_rate_limit', 'user_banned', 'email_not_confirmed']);
const revokedCodes = new Set(['refresh_token_not_found', 'refresh_token_already_used', 'session_not_found']);
// No echo or masking: even the length stays hidden. Never use readline history.
export function hiddenInput(label, input = process.stdin, output = process.stdout) {
    if (!input.isTTY || !output.isTTY)
        throw new Error('TERMINAL_INTERACTIVA_REQUERIDA');
    return new Promise((resolve, reject) => {
        let value = '';
        const wasRaw = Boolean(input.isRaw);
        emitKeypressEvents(input);
        function finish(error) {
            input.removeListener('keypress', onKey);
            input.removeListener('end', onEnd);
            input.removeListener('error', onEnd);
            input.setRawMode(wasRaw);
            input.pause();
            output.write('\n');
            if (error)
                reject(error);
            else
                resolve(value);
            value = '';
        }
        function onEnd() { finish(new Error('ENTRADA_CERRADA')); }
        function onKey(text, key = {}) {
            if (key.ctrl && ['c', 'd', 'z'].includes(key.name))
                return finish(new Error('CANCELADO'));
            if (key.name === 'return' || key.name === 'enter')
                return finish();
            if (key.name === 'backspace') {
                value = Array.from(value).slice(0, -1).join('');
                return;
            }
            if (key.ctrl || key.meta || key.name === 'escape' || !text)
                return;
            if (!/[\x00-\x1f\x7f]/u.test(text))
                value += text;
        }
        input.on('keypress', onKey);
        input.once('end', onEnd);
        input.once('error', onEnd);
        input.setRawMode(true);
        input.resume();
        output.write(label);
    });
}
function checked(result) { if (result.error)
    throw result.error; return result.data; }
async function identity(client, uuid) {
    const { user } = checked(await client.auth.getUser());
    if (!uuid || user?.id !== uuid || user.email !== EMAIL)
        throw new Error('IDENTIDAD_DIFERENTE');
    if (checked(await client.rpc('es_autorizado')) !== true)
        throw new Error('AUTORIZACION_NO_VERIFICADA');
}
export async function readSupabaseCounts(client) {
    const counts = {};
    for (const table of ['laboratorios', 'equipos']) {
        const result = await client.from(table).select('id', { count: 'exact', head: true });
        checked(result);
        if (!Number.isSafeInteger(result.count) || result.count < 0)
            throw new Error('CONTEO_INVALIDO');
        counts[table] = result.count;
    }
    return counts;
}
// Rotar Auth no depende de Atlas; la evidencia de lecturas se obtiene después y por separado.
export async function rotate({ makeClient, current, next, report = {}, verifyOnly = false, onProgress = () => { } }) {
    const clients = [];
    const fresh = () => { const c = makeClient(); clients.push(c); return c; };
    let stage = 'AUTENTICACION_INICIAL';
    report.cambio_estado = 'no_intentado';
    report.validacion_completada = false;
    report.rotacion_completada = false;
    try {
        if (!current || !next || current === next)
            throw new Error('ENTRADAS_INVALIDAS');
        const original = fresh();
        const signed = checked(await original.auth.signInWithPassword({ email: EMAIL, password: verifyOnly ? next : current }));
        const uuid = signed.user?.id;
        const oldRefresh = signed.session?.refresh_token;
        if (!oldRefresh)
            throw new Error('SESION_AUSENTE');
        stage = 'IDENTIDAD_Y_AUTORIZACION_INICIAL';
        await identity(original, uuid);
        report.identidad_y_autorizacion_inicial = true;
        if (!verifyOnly) {
            stage = 'CAMBIO_PASSWORD';
            report.cambio_estado = 'resultado_desconocido';
            await onProgress(report);
            const result = await original.auth.updateUser({ password: next, current_password: current });
            if (result.error) {
                if (result.error.status >= 400 && result.error.status < 500)
                    report.cambio_estado = 'rechazado';
                throw result.error;
            }
            report.cambio_estado = 'aceptado';
            await onProgress(report);
            if (result.data?.user?.id !== uuid)
                throw new Error('IDENTIDAD_DIFERENTE');
        }
        stage = 'LOGIN_NUEVA_PASSWORD';
        const verifier = fresh();
        const verified = checked(await verifier.auth.signInWithPassword({ email: EMAIL, password: next }));
        const verifierRefresh = verified.session?.refresh_token;
        if (!verifierRefresh)
            throw new Error('SESION_AUSENTE');
        await identity(verifier, uuid);
        report.nueva_password_uuid_y_autorizacion = true;
        stage = 'REVOCACION_GLOBAL';
        checked(await verifier.auth.signOut({ scope: 'global' }));
        report.revocacion_global_solicitada_sin_error = true;
        // Prove an earlier session cannot refresh; a network error is not proof.
        stage = 'VERIFICACION_REFRESH_REVOCADO';
        for (const refreshToken of new Set([oldRefresh, verifierRefresh])) {
            const refreshed = await fresh().auth.refreshSession({ refresh_token: refreshToken });
            if (!refreshed.error || !revokedCodes.has(refreshed.error.code))
                throw new Error('REVOCACION_NO_VERIFICADA');
        }
        report.refresh_sesion_anterior_rechazado = true;
        report.refresh_sesion_de_revocacion_rechazado = true;
        stage = 'RECHAZO_PASSWORD_ANTERIOR';
        const rejected = await fresh().auth.signInWithPassword({ email: EMAIL, password: current });
        if (!rejected.error || rejected.error.code !== 'invalid_credentials')
            throw new Error('RECHAZO_NO_VERIFICADO');
        report.password_anterior_rechazada = true;
        report.rotacion_completada = true;
        report.validacion_completada = true;
        await onProgress(report);
        // Read-only evidence is independent of credential rotation; Atlas is never used here.
        try {
            const reader = fresh();
            checked(await reader.auth.signInWithPassword({ email: EMAIL, password: next }));
            await identity(reader, uuid);
            report.conteos_supabase = await readSupabaseCounts(reader);
            report.lecturas_supabase_completadas = true;
            report.conteos_supabase_demo_esperados = report.conteos_supabase.laboratorios === 2 && report.conteos_supabase.equipos === 40;
        }
        catch {
            report.lecturas_supabase_completadas = false;
            report.bloqueo_lecturas = 'LECTURAS_SUPABASE';
        }
    }
    catch (error) {
        report.bloqueo = stage;
        if (safeCodes.has(error?.code))
            report.codigo_auth = error.code;
        report.confirmacion_adicional_requerida = ['reauthentication_needed', 'reauthentication_not_valid', 'reauth_nonce_missing', 'insufficient_aal', 'mfa_verification_required'].includes(error?.code);
    }
    finally {
        report.limpieza_sesiones = true;
        // Global after an attempted change; local if the change was never attempted/rejected.
        const scope = ['aceptado', 'resultado_desconocido'].includes(report.cambio_estado) || verifyOnly ? 'global' : 'local';
        for (const client of clients) {
            try {
                if ((await client.auth.signOut({ scope })).error)
                    report.limpieza_sesiones = false;
            }
            catch {
                report.limpieza_sesiones = false;
            }
        }
    }
    return report;
}
export function loadConfig() {
    // Deliberately read only this project's file, without importing password env vars.
    const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co') || url.username || url.password || url.search || url.hash || url.pathname !== '/' || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'))
        throw new Error('CONFIGURACION');
    return { url: url.origin, key: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
}
async function main() {
    const report = { fecha: new Date().toISOString(), modo: process.argv[2] === '--verify-only' ? 'solo_verificacion' : 'rotacion', cambio_estado: 'no_intentado', validacion_completada: false };
    let current = '', next = '', confirmation = '';
    const reportFile = new URL('../test-results/demo-password-rotation.json', import.meta.url);
    try {
        if (process.argv.length > 3 || (process.argv.length === 3 && process.argv[2] !== '--verify-only'))
            throw new Error('ARGUMENTOS');
        const config = loadConfig();
        mkdirSync(new URL('../test-results/', import.meta.url), { recursive: true });
        writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
        console.log('Cuenta DEMO: se cerrarán todas sus sesiones. Entradas ocultas, sin eco. Ctrl+C cancela la entrada.');
        current = await hiddenInput('Contraseña anterior (actual antes de rotar): ');
        next = await hiddenInput('Contraseña nueva: ');
        confirmation = await hiddenInput('Repite la contraseña nueva: ');
        if (!current || !next || current === next || next !== confirmation)
            throw new Error('ENTRADAS');
        const makeClient = () => createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(15000) }) } });
        await rotate({ makeClient, current, next, report, verifyOnly: report.modo === 'solo_verificacion', onProgress: state => writeFileSync(reportFile, JSON.stringify(state, null, 2) + '\n') });
    }
    catch {
        report.bloqueo = 'CONFIGURACION_ENTRADA_O_CANCELACION';
    }
    finally {
        current = '';
        next = '';
        confirmation = '';
    }
    // Only fixed labels, booleans and aggregate counts. Never print SDK errors.
    console.log(JSON.stringify(report, null, 2));
    try {
        writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
        console.log('Resumen sin secretos: test-results/demo-password-rotation.json (excluido de Git).');
    }
    catch {
        console.log('No se pudo guardar el resumen local.');
        process.exitCode = 1;
    }
    console.log('JWT emitidos: pueden seguir vigentes hasta expirar. Conservar la nueva contraseña en el gestor seguro.');
    if (!report.validacion_completada || !report.limpieza_sesiones)
        process.exitCode = 1;
    else if (!report.lecturas_supabase_completadas)
        process.exitCode = 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    await main();
