// Revisa navegación, errores y protección de rutas con las conexiones externas desactivadas.
import { test, expect } from '@playwright/test';
test('login visible en español sin errores de ejecución', async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Bienvenido a tu laboratorio' })).toBeVisible();
    await expect(page.getByLabel('Correo electrónico')).toBeVisible();
    await expect(page.getByLabel('Contraseña')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('login-local.png') });
});
test('validación HTML impide enviar formulario vacío', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    expect(await page.getByLabel('Correo electrónico').evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    await expect(page).toHaveURL(/login/);
});
test('configuración ausente muestra error explícito de conexión', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico').fill('demo@example.invalid');
    await page.getByLabel('Contraseña').fill('demostracion-segura');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.locator('p[role=alert]')).toContainText('Servicio no disponible');
});
test('páginas privadas no muestran administración sin servicios', async ({ page }) => {
    for (const path of ['/explorador', '/laboratorios', '/equipos', '/incidencias', '/soluciones', '/dashboard']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { name: 'Conexión pendiente' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Crear registro' })).toHaveCount(0);
    }
});
test('login cabe en pantalla móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('API de lectura falla cerrada cuando faltan conexiones', async ({ request }) => {
    for (const entity of ['laboratorios', 'equipos', 'incidencias', 'soluciones']) {
        const response = await request.get('/api/' + entity);
        expect(response.status()).toBe(503);
        expect(await response.json()).toEqual({ error: 'Servicio no disponible. Revisa la configuración y conectividad de las bases de datos.' });
        expect(response.headers()['cache-control']).toContain('no-store');
    }
});
test('mutaciones rechazan origen ajeno', async ({ request }) => {
    for (const method of ['POST', 'PUT', 'DELETE']) {
        const url = method === 'POST' ? '/api/equipos' : '/api/equipos/20000000-0000-4000-8000-000000000101';
        const response = await request.fetch(url, { method, headers: { Origin: 'https://origen-ajeno.invalid' }, data: {} });
        expect(response.status()).toBe(403);
    }
});
test('API de login rechaza entradas inválidas sin filtrar secretos', async ({ request }) => {
    const response = await request.post('/api/auth', { headers: { Origin: 'http://127.0.0.1:3100' }, data: { email: 'no-es-correo', password: 'corta' } });
    expect(response.status()).toBe(400);
    const result = await response.json();
    expect(result.error).toContain('email');
    expect(JSON.stringify(result)).not.toMatch(/MONGODB_URI|stack|sb_secret/);
});
test('endpoints y cabeceras de seguridad conservan errores controlados', async ({ request }) => {
    const unknown = await request.get('/api/desconocido');
    expect(unknown.status()).toBe(404);
    const response = await request.get('/login');
    expect(response.headers()['x-frame-options']).toBe('DENY');
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
});
test('API rechaza JSON roto y cuerpos mayores de 64 KiB', async ({ request }) => {
    const headers = { Origin: 'http://127.0.0.1:3100', 'Content-Type': 'application/json' };
    const malformed = await request.post('/api/auth', { headers, data: '{' });
    expect(malformed.status()).toBe(400);
    expect(malformed.headers()['cache-control']).toContain('no-store');
    const oversized = await request.post('/api/auth', { headers, data: JSON.stringify({ email: 'demo@example.invalid', password: 'x'.repeat(70000) }) });
    expect(oversized.status()).toBe(413);
});
