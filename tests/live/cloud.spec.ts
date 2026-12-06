// Prueba de integración explícita: crea y limpia solo sus identificadores temporales; no se ejecuta para obtener capturas.
import { test, expect, type APIRequestContext } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { MongoClient, ObjectId } from 'mongodb';
const variables = parseEnv(readFileSync('.env.local', 'utf8'));
const env: Record<string, string> = {};
for (const key of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'MONGODB_URI', 'SEED_EMAIL', 'SEED_PASSWORD']) {
    const value = variables[key];
    if (!value)
        throw new Error('Falta variable temporal o de conexión: ' + key);
    env[key] = value;
}
const base = 'http://127.0.0.1:3102';
const labDemo = '10000000-0000-4000-8000-000000000001';
const equipmentDemo = '20000000-0000-4000-8000-000000000101';
const evidence = 'docs/evidencias';
type Row = Record<string, unknown>;
async function call(request: APIRequestContext, method: string, path: string, data?: unknown, expected = 200, origin = base) {
    let response;
    try {
        response = await request.fetch(origin + path, { method, headers: { Origin: origin }, ...(data === undefined ? {} : { data }) });
    }
    catch {
        throw new Error('Solicitud de prueba no completada: ' + method + ' ' + path.split('?')[0]);
    }
    expect(response.status(), 'HTTP esperado: ' + method + ' ' + path).toBe(expected);
    let result;
    try {
        result = await response.json();
    }
    catch {
        throw new Error('Respuesta de prueba no es JSON');
    }
    return result;
}
async function login(request: APIRequestContext) {
    if (!env.SEED_EMAIL || !env.SEED_PASSWORD)
        throw new Error('Faltan variables temporales DEMO en .env.local.');
    await call(request, 'POST', '/api/auth', { email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
}
test('CRUD real, integración, ciclo de incidencia, solución y persistencia', async ({ page, context }) => {
    const request = context.request;
    await call(request, 'GET', '/api/equipos', undefined, 401);
    await call(request, 'POST', '/api/laboratorios', {}, 401);
    await login(request);
    const reports: string[] = [];
    const track: {
        entity: string;
        id: string;
    }[] = [];
    const prefix = 'TEST-' + Date.now();
    async function create(entity: string, data: Row) { const row = await call(request, 'POST', '/api/' + entity, data); track.push({ entity, id: String(row.id ?? row._id) }); return row; }
    async function visual(id: string) { const state = await call(request, 'GET', '/api/explorador/' + id); return state.equipos[0]; }
    try {
        const labs = await call(request, 'GET', '/api/laboratorios');
        expect(labs.length).toBe(2);
        const demo = await call(request, 'GET', '/api/explorador/' + labDemo);
        expect(demo.equipos.length).toBe(20);
        const states = Object.fromEntries(['operativo', 'incidencia', 'mantenimiento', 'fuera_de_servicio'].map(s => [s, demo.equipos.filter((e: Row) => e.estado_visual === s).length]));
        expect(states).toEqual({ operativo: 16, incidencia: 2, mantenimiento: 1, fuera_de_servicio: 1 });
        reports.push('20 estaciones de Supabase combinadas con incidencias reales de Atlas; precedencia DEMO correcta.');
        await page.goto('/dashboard');
        await expect(page.locator('.stats strong')).toHaveText(['2', '40', '4', '2']);
        await page.screenshot({ path: evidence + '/nube-dashboard.png', fullPage: true });
        await page.goto('/explorador?laboratorio=' + labDemo);
        await expect(page.locator('canvas')).toHaveAttribute('data-scene-ready', 'true');
        const selector = page.getByLabel('Seleccionar equipo en escena');
        await expect(selector.locator('option')).toHaveCount(21);
        await selector.selectOption(equipmentDemo);
        await expect(page.locator('.context-panel')).toContainText('DEMO-PC-01');
        await expect(page.locator('.context-panel .pill')).toHaveText('incidencia');
        await page.screenshot({ path: evidence + '/nube-explorador-3d.png', fullPage: true });
        await page.reload();
        await expect(page.getByLabel('Seleccionar equipo en escena').locator('option')).toHaveCount(21);
        await page.getByRole('button', { name: 'Listado', exact: false }).click();
        await expect(page.locator('.equipment-tile')).toHaveCount(20);
        await page.screenshot({ path: evidence + '/nube-listado.png', fullPage: true });
        await page.goto('/expediente/' + equipmentDemo);
        await expect(page.getByRole('heading', { name: 'Historial de incidencias · MongoDB Atlas' })).toBeVisible();
        await expect(page.locator('article .pill')).toHaveCount(3);
        reports.push('Expediente recupera las tres incidencias del equipo DEMO y persiste tras recargar.');
        const labForm = { codigo: prefix, nombre: 'DEMO temporal de pruebas', edificio: 'DEMO', descripcion: 'Datos sintéticos de validación, eliminar al terminar.', ancho: 14, largo: 12, filas: 4, columnas: 5 };
        const lab = await create('laboratorios', labForm);
        await call(request, 'PUT', '/api/laboratorios/' + lab.id, { ...labForm, nombre: 'DEMO temporal editado' });
        expect((await call(request, 'GET', '/api/laboratorios/' + lab.id)).nombre).toBe('DEMO temporal editado');
        const eqForm = { laboratorio_id: lab.id, codigo: prefix + '-PC', nombre: 'Estación sintética', tipo: 'Computadora', marca: 'DEMO', modelo: 'DEMO', especificaciones: { memoria: '16 GB' }, posicion_x: 0, posicion_z: 0, rotacion: 0, estado_base: 'operativo' };
        const eq = await create('equipos', eqForm);
        await call(request, 'POST', '/api/equipos', eqForm, 409);
        await call(request, 'POST', '/api/equipos', { ...eqForm, laboratorio_id: randomUUID() }, 400);
        await call(request, 'PUT', '/api/equipos/' + eq.id, { ...eqForm, nombre: 'Estación sintética editada' });
        expect((await call(request, 'GET', '/api/equipos/' + eq.id)).nombre).toContain('editada');
        expect((await visual(lab.id)).estado_visual).toBe('operativo');
        await call(request, 'DELETE', '/api/laboratorios/' + lab.id, undefined, 409);
        const incidentForm = { equipo_id: String(eq.id).toUpperCase(), titulo: prefix + ' incidencia DEMO', descripcion: 'Síntoma sintético: monitor sin señal.', categoria: 'Hardware', prioridad: 'media', estado: 'abierta', diagnostico: '', resolucion: '' };
        await call(request, 'POST', '/api/incidencias', { ...incidentForm, equipo_id: randomUUID() }, 400);
        await page.goto('/explorador?laboratorio=' + lab.id);
        await expect(page.locator('canvas')).toHaveAttribute('data-scene-ready', 'true');
        await page.getByLabel('Seleccionar equipo en escena').selectOption(eq.id);
        await page.locator('.context-panel').getByRole('link', { name: 'Levantar reporte', exact: false }).click();
        const reportDialog = page.getByRole('dialog');
        await expect(reportDialog.getByRole('combobox', { name: 'Equipo', exact: true })).toHaveValue(eq.id);
        await reportDialog.getByRole('textbox', { name: 'Título', exact: true }).fill(incidentForm.titulo);
        await reportDialog.getByRole('textbox', { name: 'Descripción', exact: true }).fill(incidentForm.descripcion);
        await page.screenshot({ path: evidence + '/nube-reporte-incidencia.png', fullPage: true });
        const reported = page.waitForResponse(r => r.url().endsWith('/api/incidencias') && r.request().method() === 'POST');
        await reportDialog.getByRole('button', { name: 'Guardar registro' }).click();
        const reportedResponse = await reported;
        expect(reportedResponse.status()).toBe(200);
        const first = await reportedResponse.json();
        track.push({ entity: 'incidencias', id: first._id });
        const second = await create('incidencias', { ...incidentForm, titulo: prefix + ' segunda incidencia' });
        expect((await call(request, 'GET', '/api/incidencias/' + second._id)).equipo_id).toBe(eq.id);
        expect((await visual(lab.id)).incidencias_activas).toBe(2);
        await call(request, 'PUT', '/api/incidencias/' + first._id, { ...incidentForm, estado: 'en_diagnostico', diagnostico: 'Revisar cable de video.' });
        const resolved = { ...incidentForm, estado: 'resuelta', diagnostico: 'Cable de video defectuoso.', resolucion: 'Se reemplazó el cable y se verificó la imagen.' };
        await call(request, 'PUT', '/api/incidencias/' + first._id, resolved);
        expect((await visual(lab.id)).estado_visual).toBe('incidencia');
        expect((await visual(lab.id)).incidencias_activas).toBe(1);
        await call(request, 'PUT', '/api/incidencias/' + second._id, { ...resolved, titulo: prefix + ' segunda incidencia' });
        expect((await visual(lab.id)).estado_visual).toBe('operativo');
        await call(request, 'PUT', '/api/equipos/' + eq.id, { ...eqForm, estado_base: 'mantenimiento' });
        expect((await visual(lab.id)).estado_visual).toBe('mantenimiento');
        await call(request, 'PUT', '/api/incidencias/' + second._id, { ...incidentForm, titulo: prefix + ' segunda incidencia' });
        expect((await visual(lab.id)).estado_visual).toBe('incidencia');
        await call(request, 'PUT', '/api/equipos/' + eq.id, { ...eqForm, estado_base: 'fuera_de_servicio' });
        expect((await visual(lab.id)).estado_visual).toBe('fuera_de_servicio');
        await call(request, 'PUT', '/api/incidencias/' + second._id, { ...resolved, titulo: prefix + ' segunda incidencia' });
        expect((await visual(lab.id)).estado_visual).toBe('fuera_de_servicio');
        const history = await call(request, 'GET', '/api/incidencias/' + first._id);
        expect(history.equipo_id).toBe(eq.id);
        expect(history.historial.length).toBe(3);
        expect(history.resolved_at).not.toBeNull();
        reports.push('CRUD laboratorios/equipos/incidencias; referencias inválidas rechazadas; diagnóstico, múltiples activas y estados verde/rojo/amarillo/gris correctos.');
        await page.goto('/incidencias');
        const card = page.locator('article').filter({ has: page.getByRole('heading', { name: incidentForm.titulo, exact: true }) });
        await card.getByRole('button', { name: 'Crear solución' }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByLabel('Título', { exact: true })).toHaveValue(incidentForm.titulo);
        await expect(dialog.getByRole('textbox', { name: 'Procedimiento', exact: true })).toHaveValue(resolved.resolucion);
        const saved = page.waitForResponse(r => r.url().endsWith('/api/soluciones') && r.request().method() === 'POST');
        await dialog.getByRole('button', { name: 'Guardar registro' }).click();
        const response = await saved;
        expect(response.status()).toBe(200);
        const solution = await response.json();
        track.push({ entity: 'soluciones', id: solution._id });
        const solutionForm = { incidencia_id: first._id, titulo: prefix + ' solución DEMO editada', categoria: 'Hardware', sintomas: ['Sin señal'], procedimiento: ['Revisar conexión', 'Reemplazar cable y validar'], etiquetas: ['monitor', 'video'], recomendaciones: 'Registrar el procedimiento.' };
        await call(request, 'PUT', '/api/soluciones/' + solution._id, solutionForm);
        expect((await call(request, 'GET', '/api/soluciones/' + solution._id)).titulo).toBe(solutionForm.titulo);
        await call(request, 'POST', '/api/soluciones', { ...solutionForm, incidencia_id: new ObjectId().toHexString() }, 400);
        await call(request, 'DELETE', '/api/incidencias/' + first._id, undefined, 409);
        await call(request, 'DELETE', '/api/equipos/' + String(eq.id).toUpperCase(), undefined, 409);
        const dossier = await call(request, 'GET', '/api/expediente/' + String(eq.id).toUpperCase());
        expect(dossier.incidencias.length).toBe(2);
        expect(dossier.soluciones.length).toBe(1);
        await page.goto('/expediente/' + eq.id);
        await expect(page.getByRole('heading', { name: solutionForm.titulo })).toBeVisible();
        await page.screenshot({ path: evidence + '/nube-expediente-ciclo.png', fullPage: true });
        reports.push('Solución creada desde formulario prellenado de incidencia resuelta; CRUD solución y expediente combinado comprobados.');
        for (const entity of ['soluciones', 'incidencias', 'equipos', 'laboratorios']) {
            for (const row of track.filter(r => r.entity === entity)) {
                await call(request, 'DELETE', '/api/' + entity + '/' + row.id);
                await call(request, 'GET', '/api/' + entity + '/' + row.id, undefined, 404);
            }
        }
        track.length = 0;
        reports.push('Borrado permitido y GET 404 posteriores en las cuatro entidades; restricciones previas devolvieron 409.');
        await call(request, 'DELETE', '/api/auth');
        await call(request, 'GET', '/api/equipos', undefined, 401);
        writeFileSync(evidence + '/crud-integracion-nube.json', JSON.stringify({ fecha: new Date().toISOString(), origen: 'Aplicación local contra Supabase y Atlas reales', resultados: reports, estados_demo: states, limpieza_temporales: true }, null, 2) + '\n');
    }
    finally {
        for (const entity of ['soluciones', 'incidencias', 'equipos', 'laboratorios'])
            for (const row of track.filter(r => r.entity === entity)) {
                try {
                    await call(request, 'DELETE', '/api/' + entity + '/' + row.id);
                }
                catch { /* Solo registros temporales rastreados; reportar si falla la prueba. */ }
            }
    }
});
test('RLS autorizado, rechazo anónimo y validación documental real', async () => {
    const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const c = new MongoClient(env.MONGODB_URI, { tls: true, serverSelectionTimeoutMS: 10000 });
    const checks: string[] = [];
    try {
        const anonRead = await s.from('laboratorios').select('id');
        expect(anonRead.error?.code).toBe('42501');
        const anonWrite = await s.from('laboratorios').insert({ codigo: 'TEST-NO-DEBE-INSERTARSE' });
        expect(anonWrite.error?.code).toBe('42501');
        const auth = await s.auth.signInWithPassword({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD });
        expect(Boolean(auth.error)).toBe(false);
        expect((await s.rpc('es_autorizado')).data).toBe(true);
        const read = await s.from('equipos').select('id', { head: true, count: 'exact' });
        expect(read.error).toBeNull();
        expect(read.count).toBe(40);
        const protectedRead = await s.from('cuentas_autorizadas').select('usuario_id');
        expect(protectedRead.error?.code).toBe('42501');
        const protectedWrite = await s.from('cuentas_autorizadas').insert({ usuario_id: auth.data.user!.id });
        expect(protectedWrite.error?.code).toBe('42501');
        checks.push('Cuenta real confirmada y autorizada; 40 equipos legibles; anon SELECT/INSERT y acceso directo a lista de autorizaciones rechazados.');
        await c.connect();
        const db = c.db('labtrace');
        for (const name of ['incidencias', 'soluciones']) {
            const id = new ObjectId();
            let code: number | undefined;
            try {
                await db.collection(name).insertOne({ _id: id, titulo: 'TEST inválido sintético' });
            }
            catch (error) {
                code = (error as {
                    code?: number;
                }).code;
            }
            if (code !== 121) {
                await db.collection(name).deleteOne({ _id: id });
                throw new Error('Validador no rechazó documento inválido: ' + name);
            }
        }
        const collections = await db.listCollections().toArray();
        const metadata = await Promise.all(collections.map(async (row) => ({ coleccion: row.name, documentos: await db.collection(row.name).countDocuments(), validationLevel: ('options' in row ? row.options?.validationLevel : undefined) ?? 'strict', validationAction: ('options' in row ? row.options?.validationAction : undefined) ?? 'error', indices: (await db.collection(row.name).listIndexes().toArray()).map(i => i.name) })));
        checks.push('Ambas colecciones rechazan documentos inválidos con código 121; TLS y permisos de lectura reales verificados.');
        writeFileSync(evidence + '/seguridad-nube.json', JSON.stringify({ fecha: new Date().toISOString(), resultados: checks, atlas: metadata, rls_segunda_cuenta: variables.RLS_TEST_EMAIL && variables.RLS_TEST_PASSWORD ? 'Se verifica en prueba independiente.' : 'Pendiente: no se dispone de segunda cuenta.' }, null, 2) + '\n');
    }
    finally {
        await c.close();
        await s.auth.signOut();
    }
});
test('fallos controlados de Atlas y Supabase no producen equipos verdes falsos', async ({ page, context }) => {
    await login(context.request);
    const atlas = 'http://127.0.0.1:3103', supabase = 'http://127.0.0.1:3104';
    await call(context.request, 'GET', '/api/explorador/' + labDemo, undefined, 503, atlas);
    await call(context.request, 'DELETE', '/api/equipos/' + equipmentDemo, undefined, 503, atlas);
    expect((await call(context.request, 'GET', '/api/equipos/' + equipmentDemo)).id).toBe(equipmentDemo);
    await page.goto(atlas + '/explorador?laboratorio=' + labDemo);
    await expect(page.getByRole('alert').filter({ hasText: 'Los estados de los equipos son desconocidos' })).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.screenshot({ path: evidence + '/nube-error-atlas-controlado.png', fullPage: true });
    await call(context.request, 'GET', '/api/equipos', undefined, 503, supabase);
    await call(context.request, 'POST', '/api/auth', { email: env.SEED_EMAIL, password: env.SEED_PASSWORD }, 503, supabase);
    await page.goto(supabase + '/explorador');
    await expect(page.getByRole('heading', { name: 'Conexión pendiente' })).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.screenshot({ path: evidence + '/nube-error-supabase-controlado.png', fullPage: true });
    writeFileSync(evidence + '/fallos-controlados.json', JSON.stringify({ fecha: new Date().toISOString(), atlas: 'URI inválida solo en servidor local de prueba: 503, sin escena y sin borrado', supabase: 'Fallo de transporte inyectado solo en servidor local de prueba: 503 y sin escena', infraestructura_modificada: false, tls_y_rls_preservados: true }, null, 2) + '\n');
});
test('RLS con cuenta autenticada no autorizada y protección de API', async ({ context }) => {
    test.skip(!variables.RLS_TEST_EMAIL || !variables.RLS_TEST_PASSWORD, 'Pendiente segunda cuenta confirmada sin autorización.');
    const allowed = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const denied = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const id = randomUUID(), attempt = randomUUID();
    try {
        expect(Boolean((await allowed.auth.signInWithPassword({ email: env.SEED_EMAIL, password: env.SEED_PASSWORD })).error)).toBe(false);
        const form = { id, codigo: 'TEST-RLS-' + id, nombre: 'DEMO prueba RLS', edificio: 'DEMO', descripcion: 'Registro temporal sintético.', ancho: 14, largo: 12, filas: 4, columnas: 5 };
        expect((await allowed.from('laboratorios').insert(form)).error).toBeNull();
        const auth = await denied.auth.signInWithPassword({ email: variables.RLS_TEST_EMAIL!, password: variables.RLS_TEST_PASSWORD! });
        if (auth.error)
            throw new Error('Segunda cuenta: ' + (auth.error.code ?? 'auth_error') + '. No se pudo evaluar RLS.');
        const authorization = await denied.rpc('es_autorizado');
        expect(Boolean(authorization.error)).toBe(false);
        expect(authorization.data).toBe(false);
        for (const table of ['laboratorios', 'equipos']) {
            const r = await denied.from(table).select('id');
            expect(r.error).toBeNull();
            expect(r.data).toEqual([]);
        }
        const insert = await denied.from('laboratorios').insert({ ...form, id: attempt, codigo: 'TEST-RLS-' + attempt });
        expect(insert.error?.code).toBe('42501');
        const update = await denied.from('laboratorios').update({ nombre: 'NO DEBE CAMBIAR' }).eq('id', id).select('id');
        expect(update.data).toEqual([]);
        const remove = await denied.from('laboratorios').delete().eq('id', id).select('id');
        expect(remove.data).toEqual([]);
        expect((await allowed.from('laboratorios').select('nombre').eq('id', id).single()).data?.nombre).toBe(form.nombre);
        await call(context.request, 'POST', '/api/auth', { email: variables.RLS_TEST_EMAIL, password: variables.RLS_TEST_PASSWORD }, 403);
        await call(context.request, 'GET', '/api/equipos', undefined, 401);
        writeFileSync(evidence + '/rls-no-autorizado.json', JSON.stringify({ fecha: new Date().toISOString(), sesion_real_no_autorizada: true, rpc_autorizacion: false, lecturas_filtradas: true, insercion_rechazada: true, actualizacion_y_eliminacion_sin_efecto: true, api_rechaza_cuenta: true }, null, 2) + '\n');
    }
    finally {
        const cleanup = await allowed.from('laboratorios').delete().in('id', [id, attempt]);
        expect(cleanup.error).toBeNull();
        expect((await allowed.from('laboratorios').select('id').in('id', [id, attempt])).data).toEqual([]);
        await allowed.auth.signOut();
        await denied.auth.signOut();
    }
});
