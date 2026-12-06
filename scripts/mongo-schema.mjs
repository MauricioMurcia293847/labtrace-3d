export const category = ['Hardware', 'Software', 'Redes', 'Periféricos', 'Otros'];
const str = { bsonType: 'string' }, date = { bsonType: 'date' };
// Los validadores exigen estructura completa y los índices cubren búsquedas y referencias frecuentes.
export const definitions = {
    incidencias: { $jsonSchema: { bsonType: 'object', required: ['_id', 'equipo_id', 'titulo', 'descripcion', 'categoria', 'prioridad', 'estado', 'diagnostico', 'resolucion', 'reportado_por', 'historial', 'created_at', 'updated_at', 'resolved_at'], additionalProperties: false, properties: {
                _id: { bsonType: 'objectId' }, equipo_id: { bsonType: 'string', pattern: '^[0-9a-fA-F-]{36}$' }, titulo: { bsonType: 'string', minLength: 1, maxLength: 200 }, descripcion: str, categoria: { enum: category }, prioridad: { enum: ['baja', 'media', 'alta', 'critica'] }, estado: { enum: ['abierta', 'en_diagnostico', 'resuelta'] }, diagnostico: str, resolucion: str, reportado_por: str, historial: { bsonType: 'array', items: { bsonType: 'object', required: ['fecha', 'tipo', 'descripcion', 'usuario'], properties: { fecha: date, tipo: str, descripcion: str, usuario: str } } }, created_at: date, updated_at: date, resolved_at: { bsonType: ['date', 'null'] }
            } } },
    soluciones: { $jsonSchema: { bsonType: 'object', required: ['_id', 'incidencia_id', 'titulo', 'categoria', 'sintomas', 'procedimiento', 'etiquetas', 'recomendaciones', 'created_at', 'updated_at'], additionalProperties: false, properties: {
                _id: { bsonType: 'objectId' }, incidencia_id: { bsonType: ['objectId', 'null'] }, titulo: { bsonType: 'string', minLength: 1, maxLength: 200 }, categoria: { enum: category }, sintomas: { bsonType: 'array', minItems: 1, items: str }, procedimiento: { bsonType: 'array', minItems: 1, items: str }, etiquetas: { bsonType: 'array', items: str }, recomendaciones: str, created_at: date, updated_at: date
            } } }
};
function canonical(value) { return JSON.stringify(value, (_, entry) => entry && typeof entry === 'object' && !Array.isArray(entry) ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))) : entry); }
// Evita collMod cuando el esquema ya coincide para no exigir privilegios adicionales.
export async function initialize(db) {
    for (const [name, validator] of Object.entries(definitions)) {
        const existing = (await db.listCollections({ name }).toArray())[0];
        if (existing) {
            const options = existing.options ?? {};
            if (canonical(options.validator) !== canonical(validator) || (options.validationLevel ?? 'strict') !== 'strict' || (options.validationAction ?? 'error') !== 'error')
                await db.command({ collMod: name, validator, validationLevel: 'strict', validationAction: 'error' });
        }
        else
            await db.createCollection(name, { validator, validationLevel: 'strict', validationAction: 'error' });
    }
    await db.collection('incidencias').createIndexes([{ key: { equipo_id: 1, estado: 1 } }, { key: { categoria: 1 } }, { key: { estado: 1, created_at: -1 } }]);
    await db.collection('soluciones').createIndexes([{ key: { incidencia_id: 1 } }, { key: { categoria: 1, etiquetas: 1 } }, { key: { titulo: 'text', sintomas: 'text', etiquetas: 'text' }, default_language: 'spanish' }]);
}
