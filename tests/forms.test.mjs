// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeForm, solutionDraft } from '../src/domain/forms.mjs';
test('normalizar listas elimina líneas vacías sin cambiar el orden de pasos', () => {
    assert.deepEqual(normalizeForm({ procedimiento: [' Revisar cable ', '', '  ', 'Reiniciar'], etiquetas: [' red ', ''], titulo: 'Guía' }), { procedimiento: ['Revisar cable', 'Reiniciar'], etiquetas: ['red'], titulo: 'Guía' });
});
test('normalizar conserva números, JSON y referencias nulas', () => {
    const form = { incidencia_id: null, ancho: 16, especificaciones: { memoria: '16 GB' } };
    assert.deepEqual(normalizeForm(form), form);
});
test('crear solución desde incidencia conserva vínculo y resolución', () => {
    const draft = solutionDraft({ recomendaciones: '', etiquetas: [] }, { _id: '300000000000000000000001', titulo: 'Conexión', categoria: 'Redes', descripcion: 'Sin conectividad', resolucion: 'Reemplazar cable y verificar' });
    assert.equal(draft.incidencia_id, '300000000000000000000001');
    assert.deepEqual(draft.procedimiento, ['Reemplazar cable y verificar']);
    assert.deepEqual(draft.sintomas, ['Sin conectividad']);
    assert.equal(draft.categoria, 'Redes');
});
