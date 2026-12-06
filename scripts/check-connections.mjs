import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { resolveSrv } from 'node:dns/promises';
import { createConnection } from 'node:net';
import { connect as connectTLS } from 'node:tls';
import { pathToFileURL } from 'node:url';
import { MongoClient } from 'mongodb';
const codes = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EACCES', 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', 'ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE', 'ERR_TLS_CERT_ALTNAME_INVALID', 'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'SELF_SIGNED_CERT_IN_CHAIN', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'ERR_TLS_CERT_SIGNATURE_ALGORITHM_UNSUPPORTED']);
// Publica solo códigos conocidos: los mensajes originales pueden incluir información de conexión.
export function safeFailure(error) {
    return { codigo: codes.has(error?.code) ? error.code : 'OTRO_ERROR', codigo_mongodb: [13, 18, 8000].includes(error?.code) ? error.code : undefined, autenticacion_rechazada: error?.code === 18 || (error?.code === 8000 && /bad auth|authentication failed|unable to authenticate/i.test(error?.message ?? '')), autorizacion_rechazada: error?.code === 13, alerta_tls_80: /alert number 80|tlsv1 alert internal error/i.test(error?.message ?? '') };
}
// Comprueba formato y opciones sin imprimir ni intentar corregir una contraseña desconocida.
export function inspectUri(uri, dbName) {
    const status = { formato_valido: false, usuario_aplicacion_correcto: false, base_correcta: dbName === 'labtrace', codificacion_credenciales_valida: false, doble_codificacion_posible: false, tls_seguro: false };
    let url;
    try {
        url = new URL(uri);
        status.formato_valido = url.protocol === 'mongodb+srv:' && url.hostname.endsWith('.mongodb.net') && !url.port && !url.hash && Boolean(url.username) && Boolean(url.password) && uri.slice(0, uri.indexOf('/', 14) === -1 ? uri.length : uri.indexOf('/', 14)).split('@').length === 2;
        status.usuario_aplicacion_correcto = decodeURIComponent(url.username) === 'labtrace_app';
        decodeURIComponent(url.password);
        status.codificacion_credenciales_valida = !/[$:/?#[\]@]/u.test(url.username + url.password) && !/%(?![0-9a-f]{2})/iu.test(url.username + url.password);
        status.doble_codificacion_posible = /%25[0-9a-f]{2}/iu.test(url.password);
        const insecure = ['tlsInsecure', 'tlsAllowInvalidCertificates', 'tlsAllowInvalidHostnames', 'sslValidate', 'tls', 'ssl'];
        status.tls_seguro = !Array.from(url.searchParams).some(([key, value]) => insecure.some(name => name.toLowerCase() === key.toLowerCase()) && (['tls', 'ssl', 'sslValidate'].some(name => name.toLowerCase() === key.toLowerCase()) ? value.toLowerCase() !== 'true' : value.toLowerCase() !== 'false'));
        status.base_correcta &&= ['/', '/labtrace', ''].includes(url.pathname);
        // Let the official driver validate options and credentials; never expose its errors.
        const parser = new MongoClient(uri, { tls: true });
        status.driver_acepta_uri = Boolean(parser.options.credentials);
    }
    catch {
        status.driver_acepta_uri = false;
    }
    return { status, host: url?.hostname, valid: status.formato_valido && status.usuario_aplicacion_correcto && status.base_correcta && status.codificacion_credenciales_valida && status.tls_seguro && status.driver_acepta_uri };
}
export function probe(host, port, { tls = false, maxVersion } = {}) {
    return new Promise(resolve => {
        let finished = false;
        const options = { host, port };
        const socket = tls ? connectTLS({ ...options, servername: host, rejectUnauthorized: true, minVersion: 'TLSv1.2', ...(maxVersion ? { maxVersion } : {}) }) : createConnection(options);
        function finish(result) { if (finished)
            return; finished = true; socket.destroy(); resolve(result); }
        socket.setTimeout(5000, () => finish({ ok: false, codigo: 'TIEMPO_AGOTADO' }));
        socket.once('error', error => finish({ ok: false, ...safeFailure(error) }));
        socket.once(tls ? 'secureConnect' : 'connect', () => finish({ ok: true, ...(tls ? { certificado_valido: socket.authorized, protocolo: socket.getProtocol() } : {}) }));
    });
}
// Separa DNS, TCP, TLS y autenticación para identificar en qué capa falla la conexión.
export async function diagnose(env) {
    const report = { fecha: new Date().toISOString(), origen: 'Diagnostico independiente, servicios reales, solo lectura', supabase: {}, mongodb: {} };
    // Public health is independent of MongoDB; this does not certify a DEMO login.
    try {
        const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
        if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co') || url.username || url.password)
            throw new Error('CONFIG');
        const response = await fetch(new URL('/auth/v1/health', url), { headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(10000) });
        report.supabase = { auth_https_disponible: response.ok, http: response.status, login_demo_verificado: false };
    }
    catch {
        report.supabase = { auth_https_disponible: false, login_demo_verificado: false };
    }
    const mongo = report.mongodb;
    const inspected = inspectUri(env.MONGODB_URI, env.MONGODB_DB);
    mongo.configuracion = inspected.status;
    if (!inspected.valid) {
        mongo.bloqueo = 'CONFIGURACION_URI';
        return report;
    }
    let records;
    try {
        records = await resolveSrv('_mongodb._tcp.' + inspected.host);
        if (!records.length || records.some(r => !r.name.endsWith('.mongodb.net') || r.port < 1024 || r.port > 65535))
            throw new Error('SRV');
        mongo.dns_srv_correcto = true;
        mongo.nodos_srv = records.length;
    }
    catch (error) {
        mongo.dns_srv_correcto = false;
        mongo.bloqueo = 'DNS';
        mongo.error = safeFailure(error);
        return report;
    }
    mongo.nodos = await Promise.all(records.slice(0, 3).map(async ({ name, port }, i) => {
        const tcp = await probe(name, port);
        if (!tcp.ok)
            return { nodo: i + 1, tcp, tls: { ok: false, no_intentado: true } };
        const tls = await probe(name, port, { tls: true });
        const tls12 = tls.ok ? undefined : await probe(name, port, { tls: true, maxVersion: 'TLSv1.2' });
        return { nodo: i + 1, tcp, tls, ...(tls12 ? { tls12 } : {}) };
    }));
    if (!mongo.nodos.some(n => n.tls.ok)) {
        mongo.autenticacion = 'no_alcanzada';
        mongo.bloqueo = mongo.nodos.some(n => n.tcp.ok) ? 'TLS_ANTES_DE_AUTENTICAR' : 'RED_TCP';
        mongo.password_nueva_verificada = false;
        mongo.lista_ip_atlas = 'requiere_comprobacion_en_panel_no_accesible_desde_driver';
        return report;
    }
    const client = new MongoClient(env.MONGODB_URI, { tls: true, maxPoolSize: 1, serverSelectionTimeoutMS: 10000, connectTimeoutMS: 7000, socketTimeoutMS: 10000 });
    try {
        await client.connect();
        mongo.autenticacion = 'correcta';
        mongo.password_nueva_verificada = true;
        const db = client.db('labtrace');
        await db.command({ ping: 1 });
        mongo.ping = true;
        mongo.conteos = { incidencias: await db.collection('incidencias').countDocuments({}), soluciones: await db.collection('soluciones').countDocuments({}) };
        mongo.lecturas_verificadas = true;
    }
    catch (error) {
        mongo.bloqueo = safeFailure(error).autenticacion_rechazada ? 'CREDENCIALES_O_AUTH_SOURCE' : error?.code === 13 ? 'PERMISOS' : 'DRIVER_CONEXION_O_LECTURA';
        mongo.error = safeFailure(error);
    }
    finally {
        await client.close().catch(() => { });
    }
    return report;
}
async function main() {
    let report;
    try {
        if (process.argv.length !== 2)
            throw new Error('ARGUMENTOS');
        const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
        report = await diagnose(env);
    }
    catch {
        report = { fecha: new Date().toISOString(), bloqueo: 'CONFIGURACION_LOCAL', mongodb: { lecturas_verificadas: false } };
    }
    console.log(JSON.stringify(report, null, 2));
    mkdirSync(new URL('../docs/evidencias/', import.meta.url), { recursive: true });
    writeFileSync(new URL('../docs/evidencias/conexiones-seguridad.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
    if (!report.mongodb.lecturas_verificadas || !report.supabase?.auth_https_disponible)
        process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    await main();
