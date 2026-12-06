import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Captura la aplicación real después de un login humano; nunca almacena cookies, claves o storageState.
const base = 'http://localhost:3000';
const folder = new URL('../docs/evidencias/', import.meta.url);
mkdirSync(folder, { recursive: true });
let browser;
try {
    if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--login-only'))
        throw new Error('ARGUMENTOS');
    browser = await chromium.launch({ channel: 'msedge', headless: false });
    const context = await browser.newContext({ viewport: { width: 1536, height: 1000 }, deviceScaleFactor: 1 });
    // El recorrido solo consulta registros. Incluso un clic accidental no puede crear o borrar datos.
    await context.route('**/api/**', async (route) => {
        const request = route.request(), url = new URL(request.url());
        if (!['GET', 'HEAD'].includes(request.method()) && url.pathname !== '/api/auth')
            return route.abort('blockedbyclient');
        return route.continue();
    });
    const page = await context.newPage();
    await page.goto(base + '/login');
    await page.getByRole('heading', { name: 'Bienvenido a tu laboratorio' }).waitFor();
    await page.screenshot({ path: fileURLToPath(new URL('mejora-login.png', folder)), fullPage: true });
    if (process.argv[2] === '--login-only') {
        console.log('Captura del login real guardada; no se inició sesión.');
    }
    else {
        console.log('Inicia sesión únicamente en la ventana de LabTrace abierta. No introduzcas contraseñas en esta terminal.');
        await page.waitForURL(url => url.pathname === '/explorador', { timeout: 600000 });
        const read = async (path) => {
            const response = await context.request.get(base + '/api/' + path);
            if (!response.ok())
                throw new Error('LECTURA');
            return response.json();
        };
        const [labs, equipment, incidents, solutions] = await Promise.all(['laboratorios', 'equipos', 'incidencias', 'soluciones'].map(read));
        if (!labs.length)
            throw new Error('SIN_LABORATORIOS');
        async function screenshot(name) {
            await page.screenshot({ path: fileURLToPath(new URL(name, folder)), fullPage: true });
        }
        await page.goto(base + '/dashboard');
        await page.getByRole('heading', { name: 'Tu laboratorio, en perspectiva' }).waitFor();
        await screenshot('mejora-dashboard.png');
        await page.goto(base + '/explorador?laboratorio=' + labs[0].id);
        await page.locator('canvas[data-scene-ready=true]').waitFor();
        await screenshot('mejora-explorador-3d.png');
        const scene = await read('explorador/' + labs[0].id);
        const selected = scene.equipos.find(row => row.incidencias_activas > 0) ?? scene.equipos[0];
        if (selected) {
            await page.getByLabel('Seleccionar equipo en escena').selectOption(selected.id);
            await page.locator('.context-panel h2').filter({ hasText: selected.codigo }).waitFor();
            await screenshot('mejora-equipo-seleccionado.png');
        }
        await page.goto(base + '/incidencias');
        await page.locator('.toolbar').waitFor();
        if (incidents.length)
            await page.locator('.record-card').first().waitFor();
        else
            await page.getByRole('heading', { name: 'No hay registros para mostrar' }).waitFor();
        await screenshot('mejora-incidencias.png');
        await page.goto(base + '/soluciones');
        await page.locator('.toolbar').waitFor();
        if (solutions.length) {
            await page.locator('.record-card').first().waitFor();
            await page.locator('.record-details summary').first().click();
        }
        else
            await page.getByRole('heading', { name: 'No hay registros para mostrar' }).waitFor();
        await screenshot('mejora-conocimiento.png');
        const report = { fecha: new Date().toISOString(), origen: 'Aplicacion local conectada a Supabase y MongoDB Atlas reales; login humano', solo_lecturas: true, conteos: { laboratorios: labs.length, equipos: equipment.length, incidencias: incidents.length, soluciones: solutions.length }, capturas: ['mejora-login.png', 'mejora-dashboard.png', 'mejora-explorador-3d.png', ...(selected ? ['mejora-equipo-seleccionado.png'] : []), 'mejora-incidencias.png', 'mejora-conocimiento.png'] };
        writeFileSync(new URL('mejora-interfaz.json', folder), JSON.stringify(report, null, 2) + '\n');
        console.log('Capturas reales y resumen sin secretos guardados en docs/evidencias. No se modificaron registros.');
    }
}
catch {
    console.error('Captura incompleta. Revisa que LabTrace siga en localhost:3000, completa el login y verifica las conexiones. No se guardaron credenciales.');
    process.exitCode = 1;
}
finally {
    await browser?.close();
}
