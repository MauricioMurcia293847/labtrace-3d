// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deletionConflict, solutionReferenceValid } from '../src/domain/constraints.mjs';
test('no eliminar equipos con incidencias de cualquier estado', () => assert.ok(deletionConflict('equipos', 1)));
test('no eliminar incidencias con soluciones', () => assert.ok(deletionConflict('incidencias', 2)));
test('permitir eliminación sin referencias', () => { assert.equal(deletionConflict('equipos', 0), null); assert.equal(deletionConflict('incidencias', 0), null); });
test('soluciones requieren una incidencia existente y resuelta', () => { assert.equal(solutionReferenceValid(null), false); assert.equal(solutionReferenceValid({ estado: 'abierta' }), false); assert.equal(solutionReferenceValid({ estado: 'en_diagnostico' }), false); assert.equal(solutionReferenceValid({ estado: 'resuelta' }), true); });
