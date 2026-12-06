import 'server-only';
import { ObjectId } from 'mongodb';
import { session, AppError } from '@/auth/session';
import { mongo } from '@/data/mongo';
import { schemas, uuid, objectId } from '@/validation/schemas';
import type { Entity } from '@/types/models';
import { integrate } from '@/domain/integration.mjs';
import { deletionConflict, solutionReferenceValid } from '@/domain/constraints.mjs';
const relational = (entity: Entity) => entity === 'laboratorios' || entity === 'equipos';
// Traduce restricciones relacionales a errores útiles sin filtrar detalles del proveedor.
function check(error: unknown) {
    if (!error)
        return;
    const code = typeof error === 'object' && 'code' in error ? String(error.code) : '';
    if (code === '23505')
        throw new AppError(409, 'El código ya existe. Utiliza uno diferente.');
    if (code === '23503')
        throw new AppError(409, 'No se puede completar la operación: hay registros relacionados o la referencia no existe.');
    if (code === '23514')
        throw new AppError(400, 'Los datos no cumplen las restricciones del registro.');
    if (code === 'PGRST116')
        throw new AppError(404, 'El registro no existe.');
    throw new AppError(503, 'Supabase no está disponible. Revisa la conexión antes de continuar.');
}
// La sesión y el identificador se validan antes de elegir la base correspondiente.
export async function get(entity: Entity, id: string) {
    const { db } = await session();
    id = (relational(entity) ? uuid : objectId).parse(id);
    if (relational(entity)) {
        const { data, error } = await db.from(entity).select('*').eq('id', id).maybeSingle();
        check(error);
        if (!data)
            throw new AppError(404, 'El registro no existe.');
        return data;
    }
    const record = await (await mongo()).collection(entity).findOne({ _id: new ObjectId(id) });
    if (!record)
        throw new AppError(404, 'El registro no existe.');
    return record;
}
// El límite protege la interfaz; todos los listados siguen sujetos a autorización.
export async function list(entity: Entity) {
    const { db } = await session();
    if (relational(entity)) {
        const { data, error } = await db.from(entity).select('*').order('created_at', { ascending: false }).limit(1000);
        check(error);
        return data ?? [];
    }
    return (await mongo()).collection(entity).find({}).sort({ updated_at: -1 }).limit(1000).toArray();
}
// Conserva relaciones entre proveedores y genera auditoría con la identidad de la sesión.
export async function save(entity: Entity, input: unknown, id?: string) {
    const { db, user } = await session();
    if (id)
        id = (relational(entity) ? uuid : objectId).parse(id);
    const value: Record<string, unknown> = schemas[entity].parse(input);
    // Las coordenadas deben respetar las dimensiones actuales del laboratorio.
    if (entity === 'equipos') {
        const e = schemas.equipos.parse(value);
        const { data: lab, error } = await db.from('laboratorios').select('*').eq('id', e.laboratorio_id).single();
        if (error || !lab)
            throw new AppError(400, 'El laboratorio no existe.');
        if (Math.abs(e.posicion_x) > lab.ancho / 2 - 0.8 || Math.abs(e.posicion_z) > lab.largo / 2 - 0.8)
            throw new AppError(400, 'La estación debe quedar dentro del laboratorio con margen de 0.8 m.');
    }
    if (entity === 'laboratorios' && id) {
        const l = schemas.laboratorios.parse(value);
        const { data: equipment, error } = await db.from('equipos').select('posicion_x,posicion_z').eq('laboratorio_id', id);
        check(error);
        if (equipment?.some(e => Math.abs(e.posicion_x) > l.ancho / 2 - 0.8 || Math.abs(e.posicion_z) > l.largo / 2 - 0.8))
            throw new AppError(409, 'Las nuevas dimensiones dejarían equipos fuera del laboratorio.');
    }
    if (relational(entity)) {
        const query = id ? db.from(entity).update(value).eq('id', id) : db.from(entity).insert(value);
        const { data, error } = await query.select().single();
        check(error);
        return data;
    }
    const m = await mongo(), collection = m.collection(entity), now = new Date();
    const previous = id ? await collection.findOne({ _id: new ObjectId(id) }) : null;
    if (id && !previous)
        throw new AppError(404, 'El registro ya no existe.');
    let document: Record<string, unknown> = { ...value, updated_at: now };
    if (entity === 'incidencias') {
        const i = schemas.incidencias.parse(value);
        const { data: equipment, error } = await db.from('equipos').select('id').eq('id', i.equipo_id).single();
        if (error || !equipment)
            throw new AppError(400, 'El equipo no existe.');
        if (previous && previous.equipo_id !== i.equipo_id)
            throw new AppError(400, 'No se puede cambiar el equipo de una incidencia.');
        document = { ...document, resolved_at: i.estado === 'resuelta' ? (previous?.resolved_at ?? now) : null };
        const event = { fecha: now, tipo: previous ? (previous.estado !== i.estado ? 'cambio_estado' : 'edicion') : 'reporte', descripcion: previous ? 'Registro actualizado: ' + i.estado : 'Incidencia reportada', usuario: user.id };
        if (id) {
            await m.collection<{
                historial: typeof event[];
            }>('incidencias').updateOne({ _id: new ObjectId(id) }, { $set: document, $push: { historial: event } });
            return { _id: id, ...document };
        }
        document = { ...document, reportado_por: user.id, historial: [event] };
    }
    if (entity === 'soluciones') {
        const s = schemas.soluciones.parse(value);
        document.incidencia_id = s.incidencia_id ? new ObjectId(s.incidencia_id) : null;
        if (s.incidencia_id) {
            const incident = await m.collection('incidencias').findOne({ _id: new ObjectId(s.incidencia_id) });
            if (!solutionReferenceValid(incident))
                throw new AppError(400, 'La incidencia de origen debe existir y estar resuelta.');
        }
    }
    if (id) {
        await collection.updateOne({ _id: new ObjectId(id) }, { $set: document });
        return { _id: id, ...document };
    }
    const result = await collection.insertOne({ ...document, created_at: now });
    return { _id: result.insertedId, ...document };
}
// Las referencias de Atlas se comprueban antes del borrado; no hay transacción distribuida.
export async function remove(entity: Entity, id: string) {
    const { db } = await session();
    id = (relational(entity) ? uuid : objectId).parse(id);
    if (entity === 'equipos') {
        const conflict = deletionConflict(entity, await (await mongo()).collection('incidencias').countDocuments({ equipo_id: id }, { limit: 1 }));
        if (conflict)
            throw new AppError(409, conflict);
    }
    if (entity === 'incidencias') {
        const conflict = deletionConflict(entity, await (await mongo()).collection('soluciones').countDocuments({ incidencia_id: new ObjectId(id) }, { limit: 1 }));
        if (conflict)
            throw new AppError(409, conflict);
    }
    if (relational(entity)) {
        const { data, error } = await db.from(entity).delete().eq('id', id).select('id');
        check(error);
        if (!data?.length)
            throw new AppError(404, 'El registro ya no existe.');
    }
    else {
        const result = await (await mongo()).collection(entity).deleteOne({ _id: new ObjectId(id) });
        if (!result.deletedCount)
            throw new AppError(404, 'El registro ya no existe.');
    }
}
// La escena recibe posiciones SQL y estados derivados de las incidencias, nunca colores inventados.
export async function explore(id: string) {
    id = uuid.parse(id);
    const { db } = await session();
    const [{ data: lab, error: le }, { data: equipment, error: ee }] = await Promise.all([db.from('laboratorios').select('*').eq('id', id).single(), db.from('equipos').select('*').eq('laboratorio_id', id).order('codigo')]);
    check(le || ee);
    if (!lab)
        throw new AppError(404, 'Laboratorio no encontrado.');
    const incidents = await (await mongo()).collection<{
        equipo_id: string;
        estado: string;
    }>('incidencias').find({ equipo_id: { $in: (equipment ?? []).map(e => e.id) } }).toArray();
    return { laboratorio: lab, equipos: integrate(equipment ?? [], incidents), fuentes: ['Supabase PostgreSQL', 'MongoDB Atlas'] };
}
// Une el expediente por UUID y busca conocimiento relacionado sin duplicar las soluciones vinculadas.
export async function dossier(id: string) {
    id = uuid.parse(id);
    const { db } = await session();
    const { data: equipment, error } = await db.from('equipos').select('*,laboratorios(*)').eq('id', id).single();
    check(error);
    if (!equipment)
        throw new AppError(404, 'Equipo no encontrado.');
    const m = await mongo(), incidents = await m.collection('incidencias').find({ equipo_id: id }).sort({ created_at: -1 }).toArray();
    const solutions = await m.collection('soluciones').find({ incidencia_id: { $in: incidents.map(i => i._id) } }).toArray();
    const categories = [...new Set(incidents.map(i => i.categoria))];
    const tags = [...new Set(solutions.flatMap(s => s.etiquetas ?? []))];
    const related = await m.collection('soluciones').find({ $or: [{ categoria: { $in: categories } }, { etiquetas: { $in: tags } }], _id: { $nin: solutions.map(s => s._id) } }).limit(10).toArray();
    return { equipo: equipment, incidencias: incidents, soluciones: solutions, relacionadas: related, fuentes: { equipo: 'Supabase PostgreSQL', incidencias: 'MongoDB Atlas', soluciones: 'MongoDB Atlas' } };
}
