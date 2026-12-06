// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schemas, uuid, objectId } from '../src/validation/schemas.ts';
const lab = { codigo: 'DEMO', nombre: 'Laboratorio', edificio: 'DEMO', descripcion: 'Datos de prueba', ancho: 16, largo: 14, filas: 4, columnas: 5 };
const incident = { equipo_id: '20000000-0000-4000-8000-000000000101', titulo: 'Prueba', descripcion: 'Descripción de prueba', categoria: 'Hardware', prioridad: 'media', estado: 'abierta', diagnostico: '', resolucion: '' };
const solution = { incidencia_id: null, titulo: 'Guía', categoria: 'Hardware', sintomas: ['Sin imagen'], procedimiento: ['Verificar cable'], etiquetas: [], recomendaciones: '' };
test('laboratorio válido y normalización de texto', () => assert.equal(schemas.laboratorios.parse({ ...lab, codigo: ' DEMO ' }).codigo, 'DEMO'));
test('dimensiones cero, negativas y excesivas rechazadas', () => { for (const ancho of [0, -1, 101])
    assert.equal(schemas.laboratorios.safeParse({ ...lab, ancho }).success, false); });
test('filas y columnas deben ser enteros positivos acotados', () => { for (const filas of [0, 1.5, 31])
    assert.equal(schemas.laboratorios.safeParse({ ...lab, filas }).success, false); });
test('campos y operadores arbitrarios se rechazan', () => assert.equal(schemas.laboratorios.safeParse({ ...lab, $set: { nombre: 'malicioso' } }).success, false));
test('UUID y ObjectId inválidos rechazados', () => { assert.equal(uuid.safeParse('no-uuid').success, false); assert.equal(objectId.safeParse('zzzzzzzzzzzzzzzzzzzzzzzz').success, false); assert.equal(objectId.safeParse('300000000000000000000001').success, true); });
test('incidencias requieren referencia UUID y enumeraciones permitidas', () => { assert.equal(schemas.incidencias.safeParse(incident).success, true); for (const value of [{ equipo_id: 'x' }, { estado: 'cerrada' }, { categoria: 'Desconocida' }, { prioridad: 'urgente' }])
    assert.equal(schemas.incidencias.safeParse({ ...incident, ...value }).success, false); });
test('resolver exige una resolución significativa', () => { assert.equal(schemas.incidencias.safeParse({ ...incident, estado: 'resuelta' }).success, false); assert.equal(schemas.incidencias.safeParse({ ...incident, estado: 'resuelta', resolucion: 'Cable reemplazado y verificado.' }).success, true); });
test('identidad e historial no se aceptan desde el cliente', () => { for (const value of [{ reportado_por: 'otro' }, { historial: [] }, { resolved_at: new Date() }])
    assert.equal(schemas.incidencias.safeParse({ ...incident, ...value }).success, false); });
test('solución exige pasos y síntomas y admite artículo independiente', () => { assert.equal(schemas.soluciones.safeParse(solution).success, true); for (const value of [{ procedimiento: [] }, { sintomas: [] }, { incidencia_id: 'x' }])
    assert.equal(schemas.soluciones.safeParse({ ...solution, ...value }).success, false); });
test('límites de texto y de pasos se respetan', () => { assert.equal(schemas.soluciones.safeParse({ ...solution, titulo: 'x'.repeat(201) }).success, false); assert.equal(schemas.soluciones.safeParse({ ...solution, procedimiento: Array(51).fill('paso') }).success, false); });
test('equipo valida posición, estado y especificaciones simples', () => {
    const equipment = { laboratorio_id: incident.equipo_id, codigo: 'PC-01', nombre: 'Estación', tipo: 'Computadora', marca: 'DEMO', modelo: 'DEMO', especificaciones: { memoria: '16 GB' }, posicion_x: 0, posicion_z: 0, rotacion: 0, estado_base: 'operativo' };
    assert.equal(schemas.equipos.safeParse(equipment).success, true);
    for (const value of [{ posicion_x: 51 }, { rotacion: 361 }, { estado_base: 'verde' }, { especificaciones: { $where: { op: 'x' } } }])
        assert.equal(schemas.equipos.safeParse({ ...equipment, ...value }).success, false);
});
test('UUID y ObjectId se normalizan para conservar referencias entre proveedores', () => {
    const id = 'abcdefab-1234-4567-89ab-abcdefabcdef';
    assert.equal(uuid.parse(id.toUpperCase()), id);
    assert.equal(objectId.parse('ABCDEF123456ABCDEF123456'), 'abcdef123456abcdef123456');
    assert.equal(schemas.incidencias.parse({ ...incident, equipo_id: id.toUpperCase() }).equipo_id, id);
});
