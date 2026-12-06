// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { initialize, definitions } from '../scripts/mongo-schema.mjs';
function fake(options) { const calls = []; return { calls, listCollections: ({ name }) => ({ toArray: async () => options ? [{ name, options }] : [] }), createCollection: async (name, opts) => calls.push(['create', name, opts]), command: async (cmd) => calls.push(['collMod', cmd.collMod]), collection: () => ({ createIndexes: async () => { } }) }; }
test('inicializar colecciones nuevas incluye validación estricta', async () => { const db = fake(null); await initialize(db); assert.equal(db.calls.length, 2); assert.ok(db.calls.every(c => c[2].validationAction === 'error')); });
test('reinicializar esquema idéntico evita collMod y permisos adicionales', async () => {
    const db = fake({});
    db.listCollections = ({ name }) => ({ toArray: async () => [{ name, options: { validator: definitions[name], validationLevel: 'strict', validationAction: 'error' } }] });
    await initialize(db);
    assert.equal(db.calls.length, 0);
});
test('esquema distinto requiere collMod, sin omitir validación', async () => { const db = fake({ validator: {} }); await initialize(db); assert.equal(db.calls.filter(c => c[0] === 'collMod').length, 2); });
