// Comprueba renderizado y selección geométrica sobre un escenario local, separado de la evidencia de nube.
import { test, expect } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';
const sceneURL = 'http://127.0.0.1:3101';
test('motor real: contexto WebGL, selección geométrica, teclado y cámara', async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(sceneURL);
    const selector = page.getByLabel('Seleccionar equipo en escena');
    await expect(selector.locator('option')).toHaveCount(3);
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('data-scene-ready', 'true');
    const renderer = await canvas.evaluate((element: HTMLCanvasElement) => { const gl = element.getContext('webgl2') ?? element.getContext('webgl'); return gl ? { version: gl.getParameter(gl.VERSION), width: gl.drawingBufferWidth, height: gl.drawingBufferHeight } : null; });
    expect(renderer).not.toBeNull();
    expect(renderer?.width).toBeGreaterThan(0);
    const box = await canvas.boundingBox();
    if (!box)
        throw new Error('Canvas sin dimensiones');
    const camera = new PerspectiveCamera(42, box.width / box.height, 0.1, 800);
    const position = JSON.parse((await canvas.getAttribute('data-camera-position'))!);
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(0, 0.5, 0);
    camera.updateMatrixWorld();
    const point = new Vector3(2, 0.85, 0).project(camera);
    await page.mouse.click(box.x + (point.x + 1) * box.width / 2, box.y + (1 - point.y) * box.height / 2);
    await expect(page.getByLabel('Selección de prueba')).toHaveText('20000000-0000-4000-8000-000000000002');
    await expect(selector).toHaveValue('20000000-0000-4000-8000-000000000002');
    await selector.selectOption('20000000-0000-4000-8000-000000000001');
    await expect(page.getByLabel('Selección de prueba')).toHaveText('20000000-0000-4000-8000-000000000001');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 30, { steps: 10 });
    await page.mouse.up();
    await page.mouse.wheel(0, 150);
    const beforeZoom = await canvas.getAttribute('data-camera-position');
    await page.getByRole('button', { name: 'Acercar', exact: true }).click();
    await expect.poll(() => canvas.getAttribute('data-camera-position')).not.toBe(beforeZoom);
    await page.getByRole('group', { name: /Vista tridimensional/ }).focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.getByRole('button', { name: 'Restablecer cámara' }).click();
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page.locator('canvas')).toHaveAttribute('data-scene-ready', 'true');
    await expect(selector).toHaveValue('20000000-0000-4000-8000-000000000001');
    expect(errors).toEqual([]);
    await testInfo.attach('contexto-webgl-local', { body: JSON.stringify(renderer), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath('motor-3d-fixture-local.png') });
});
test('motor muestra alternativa explícita sin WebGL', async ({ page }) => {
    await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) { if (String(args[0]).startsWith('webgl') || String(args[0]) === 'experimental-webgl')
        return null; return original.apply(this, args); } as typeof original; });
    await page.goto(sceneURL);
    await expect(page.getByText('No se pudo iniciar WebGL')).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Utiliza la vista de listado para consultar los mismos datos.')).toBeVisible();
});
