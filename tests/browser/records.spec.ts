import { test, expect } from '@playwright/test';
// Las solicitudes se interceptan en el navegador; estas pruebas no crean registros en Atlas o Supabase.
const base = 'http://127.0.0.1:3101/records';
const equipment = { id: '20000000-0000-4000-8000-000000000001', codigo: 'PRUEBA-01', nombre: 'Estación local' };
const incident = { _id: '300000000000000000000001', equipo_id: equipment.id, titulo: 'Incidencia sintética local', descripcion: 'Monitor de prueba sin señal.', categoria: 'Hardware', prioridad: 'critica', estado: 'en_diagnostico', diagnostico: '', resolucion: '', updated_at: '2026-12-01T12:00:00Z' };
test('incidencias: prioridad, filtro y edición conservan la referencia de equipo', async ({ page }) => {
    let sent: Record<string, unknown> | undefined;
    await page.route('**/api/**', async (route) => {
        const request = route.request();
        if (request.method() === 'PUT') {
            sent = request.postDataJSON();
            return route.fulfill({ json: { ok: true } });
        }
        return route.fulfill({ json: request.url().endsWith('/equipos') ? [equipment] : [incident] });
    });
    await page.goto(base);
    await expect(page.getByText('Crítica', { exact: true })).toBeVisible();
    await page.getByLabel('Filtrar registros').selectOption('resuelta');
    await expect(page.getByRole('heading', { name: 'No hay registros para mostrar' })).toBeVisible();
    await page.getByLabel('Filtrar registros').selectOption('');
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Equipo', exact: true })).toBeDisabled();
    await dialog.getByRole('textbox', { name: 'Diagnóstico', exact: true }).fill('Revisión del cable de señal.');
    await dialog.getByRole('textbox', { name: 'Resolución', exact: true }).fill('Cable sustituido y monitor verificado.');
    await dialog.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('resuelta');
    await dialog.getByRole('button', { name: 'Guardar registro' }).click();
    await expect(page.getByText('Registro guardado correctamente.')).toBeVisible();
    expect(sent?.equipo_id).toBe(equipment.id);
    expect(sent?.estado).toBe('resuelta');
});
test('conocimiento: pasos visibles y edición multilínea conservan arrays normalizados', async ({ page }) => {
    let sent: Record<string, unknown> | undefined;
    const solution = { _id: '400000000000000000000001', incidencia_id: null, titulo: 'Artículo sintético local', categoria: 'Hardware', sintomas: ['Sin señal'], procedimiento: ['Verificar cable.', 'Probar monitor.'], etiquetas: ['monitor'], recomendaciones: 'Prueba local sin persistencia.' };
    await page.route('**/api/**', async (route) => {
        if (route.request().method() === 'PUT') {
            sent = route.request().postDataJSON();
            return route.fulfill({ json: { ok: true } });
        }
        return route.fulfill({ json: route.request().url().endsWith('/soluciones') ? [solution] : [{ ...incident, estado: 'resuelta' }] });
    });
    await page.goto(base + '?entity=soluciones');
    await page.getByText('Consultar procedimiento', { exact: false }).click();
    await expect(page.locator('.steps li')).toHaveCount(2);
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('textbox', { name: 'Procedimiento', exact: true })).toHaveValue('Verificar cable.\nProbar monitor.');
    await dialog.getByRole('textbox', { name: 'Procedimiento', exact: true }).fill('Paso uno.\n\nPaso dos.');
    await dialog.getByRole('button', { name: 'Guardar registro' }).click();
    await expect(page.getByText('Registro guardado correctamente.')).toBeVisible();
    expect(sent?.procedimiento).toEqual(['Paso uno.', 'Paso dos.']);
});
test('formulario: diálogo modal, teclado Escape y retorno de foco', async ({ page }) => {
    await page.route('**/api/**', route => route.fulfill({ json: route.request().url().endsWith('/equipos') ? [equipment] : [incident] }));
    await page.goto(base);
    const edit = page.getByRole('button', { name: 'Editar', exact: true });
    await edit.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(element => element.matches(':modal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(edit).toBeFocused();
});
