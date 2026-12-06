// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { visualState, integrate, position } from '../src/domain/integration.mjs';
test('precedencia: fuera de servicio domina las incidencias', () => assert.equal(visualState('fuera_de_servicio', [{ estado: 'abierta' }]), 'fuera_de_servicio'));
test('incidencia activa domina mantenimiento', () => assert.equal(visualState('mantenimiento', [{ estado: 'en_diagnostico' }]), 'incidencia'));
test('resolver una incidencia conserva otras activas', () => assert.equal(visualState('operativo', [{ estado: 'resuelta' }, { estado: 'abierta' }]), 'incidencia'));
test('resolver no elimina mantenimiento administrativo', () => assert.equal(visualState('mantenimiento', [{ estado: 'resuelta' }]), 'mantenimiento'));
test('equipo operativo sin incidencias es verde', () => assert.equal(visualState('operativo', []), 'operativo'));
test('sin MongoDB no se representa disponibilidad', () => { for (const base of ['operativo', 'mantenimiento', 'fuera_de_servicio'])
    assert.equal(visualState(base, null), 'desconocido'); });
test('estado administrativo inválido se marca desconocido', () => assert.equal(visualState('otro', []), 'desconocido'));
test('integración agrupa por UUID y cuenta activas', () => {
    const rows = integrate([{ id: 'a', estado_base: 'operativo' }, { id: 'b', estado_base: 'mantenimiento' }], [{ equipo_id: 'a', estado: 'abierta' }, { equipo_id: 'a', estado: 'resuelta' }, { equipo_id: 'a', estado: 'en_diagnostico' }]);
    assert.equal(rows[0].incidencias_activas, 2);
    assert.equal(rows[0].estado_visual, 'incidencia');
    assert.equal(rows[1].estado_visual, 'mantenimiento');
});
test('transición de levantar y resolver conserva precedencia', () => {
    const eq = [{ id: 'a', estado_base: 'operativo' }];
    assert.equal(integrate(eq, [])[0].estado_visual, 'operativo');
    assert.equal(integrate(eq, [{ equipo_id: 'a', estado: 'abierta' }])[0].estado_visual, 'incidencia');
    assert.equal(integrate(eq, [{ equipo_id: 'a', estado: 'resuelta' }])[0].estado_visual, 'operativo');
});
test('distribución genera 20 posiciones distintas dentro del laboratorio', () => {
    const lab = { ancho: 16, largo: 14, filas: 4, columnas: 5 }, positions = Array.from({ length: 20 }, (_, i) => position(i, lab));
    assert.equal(new Set(positions.map(p => JSON.stringify(p))).size, 20);
    positions.forEach(p => { assert.ok(Math.abs(p.posicion_x) < 7.2); assert.ok(Math.abs(p.posicion_z) < 6.2); });
    assert.throws(() => position(20, lab));
});
