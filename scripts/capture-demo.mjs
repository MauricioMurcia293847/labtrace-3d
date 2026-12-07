import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Captura la aplicación real después de un login humano; nunca almacena cookies, claves o storageState.
const productionCheck = process.argv[2] === '--production-check';
const base = productionCheck ? 'https://labtrace-3d.vercel.app' : 'http://localhost:3000';
const checks = {};
let stage = 'INICIO';
const folder = new URL('../docs/evidencias/', import.meta.url);
mkdirSync(folder, { recursive: true });
let browser;
try {
    if (process.argv.length > 3 || (process.argv[2] && !['--login-only', '--production-check'].includes(process.argv[2])))
        throw new Error('ARGUMENTOS');
    browser = await chromium.launch({ channel: 'msedge', headless: false });
    const context = await browser.newContext({ viewport: { width: 1536, height: 1000 }, deviceScaleFactor: 1 });
    // El recorrido solo consulta registros. Incluso un clic accidental no puede crear o borrar datos.
    await context.route('**/api/**', async (route) => {
        const request = route.request(), url = new URL(request.url());
        if (!['GET', 'HEAD'].includes(request.method()) && !(url.origin === base && url.pathname === '/api/auth' && request.method() === 'POST'))
            return route.abort('blockedbyclient');
        return route.continue();
    });
    const page = await context.newPage();
    stage = 'LOGIN';
    await page.goto(base + '/login');
    await page.getByRole('heading', { name: 'Bienvenido a tu laboratorio' }).waitFor();
    if (!productionCheck) await page.screenshot({ path: fileURLToPath(new URL('mejora-login.png', folder)), fullPage: true });
    if (process.argv[2] === '--login-only') {
        console.log('Captura del login real guardada; no se inició sesión.');
    }
    else {
        console.log(productionCheck ? 'Inicia sesión únicamente en https://labtrace-3d.vercel.app, en la ventana Edge abierta. No se tomarán nuevas capturas.' : 'Inicia sesión únicamente en la ventana de LabTrace abierta. No introduzcas contraseñas en esta terminal.');
        await page.waitForURL(url => url.origin === base && url.pathname === '/explorador', { timeout: 600000 });
        checks.login = true;
        stage = 'LECTURAS_AUTENTICADAS';
        const read = async (path) => {
            const response = await context.request.get(base + '/api/' + path);
            if (!response.ok())
                throw new Error('LECTURA');
            return response.json();
        };
        const [labs, equipment, incidents, solutions] = await Promise.all(['laboratorios', 'equipos', 'incidencias', 'soluciones'].map(read));
        checks.api_autenticadas = true;
        if (!labs.length)
            throw new Error('SIN_LABORATORIOS');
        async function screenshot(name) {
            if (!productionCheck) await page.screenshot({ path: fileURLToPath(new URL(name, folder)), fullPage: true });
        }
        stage = 'DASHBOARD';
        await page.goto(base + '/dashboard');
        await page.getByRole('heading', { name: 'Tu laboratorio, en perspectiva' }).waitFor();
        checks.dashboard = true;
        await screenshot('mejora-dashboard.png');
        stage = 'EXPLORADOR_3D';
        await page.goto(base + '/explorador?laboratorio=' + labs[0].id);
        await page.locator('canvas[data-scene-ready=true]').waitFor();
        checks.webgl = await page.locator('canvas').evaluate(canvas => Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl')));
        if (!checks.webgl) throw new Error('WEBGL');
        checks.explorador = true;
        await screenshot('mejora-explorador-3d.png');
        const scene = await read('explorador/' + labs[0].id);
        const selected = scene.equipos.find(row => row.incidencias_activas > 0) ?? scene.equipos[0];
        if (selected) {
            await page.getByLabel('Seleccionar equipo en escena').selectOption(selected.id);
            await page.locator('.context-panel h2').filter({ hasText: selected.codigo }).waitFor();
            checks.seleccion_equipo = true;
            await screenshot('mejora-equipo-seleccionado.png');
        }
        stage = 'INCIDENCIAS';
        await page.goto(base + '/incidencias');
        await page.locator('.toolbar').waitFor();
        if (incidents.length)
            await page.locator('.record-card').first().waitFor();
        else
            await page.getByRole('heading', { name: 'No hay registros para mostrar' }).waitFor();
        checks.incidencias = true;
        await screenshot('mejora-incidencias.png');
        stage = 'SOLUCIONES';
        await page.goto(base + '/soluciones');
        await page.locator('.toolbar').waitFor();
        if (solutions.length) {
            await page.locator('.record-card').first().waitFor();
            await page.locator('.record-details summary').first().click();
        }
        else
            await page.getByRole('heading', { name: 'No hay registros para mostrar' }).waitFor();
        checks.soluciones = true;
        await screenshot('mejora-conocimiento.png');
        const report = { fecha: new Date().toISOString(), origen: 'Aplicacion local conectada a Supabase y MongoDB Atlas reales; login humano', solo_lecturas: true, conteos: { laboratorios: labs.length, equipos: equipment.length, incidencias: incidents.length, soluciones: solutions.length }, capturas: ['mejora-login.png', 'mejora-dashboard.png', 'mejora-explorador-3d.png', ...(selected ? ['mejora-equipo-seleccionado.png'] : []), 'mejora-incidencias.png', 'mejora-conocimiento.png'] };
        const result = productionCheck ? { fecha: report.fecha, url_produccion: base, origen: 'Produccion Vercel; autenticacion humana; solo lectura', verificacion_completada: true, comprobaciones: checks, conteos: report.conteos, nuevas_capturas: false } : report;
        writeFileSync(new URL(productionCheck ? 'produccion-autenticada.json' : 'mejora-interfaz.json', folder), JSON.stringify(result, null, 2) + '\n');
        console.log(productionCheck ? 'Comprobacion terminada: docs/evidencias/produccion-autenticada.json. No se modificaron registros.' : 'Capturas reales y resumen sin secretos guardados en docs/evidencias. No se modificaron registros.');
    }
}
catch {
    if (productionCheck) writeFileSync(new URL('produccion-autenticada.json', folder), JSON.stringify({fecha:new Date().toISOString(),url_produccion:base,verificacion_completada:false,bloqueo:stage,comprobaciones:checks,solo_lectura:true},null,2)+'\n');
    console.error('Comprobacion incompleta. Revisa la URL elegida, completa el login en Edge y verifica las conexiones. No se guardaron credenciales.');
    process.exitCode = 1;
}
finally {
    await browser?.close();
}
