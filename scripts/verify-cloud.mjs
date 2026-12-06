// Verifica persistencia y referencias mediante lecturas reales; las claves de prueba se mantienen fuera de la evidencia.
import { writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { MongoClient } from 'mongodb';
import { uuid } from '../src/validation/schemas.ts';
const required = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'MONGODB_URI', 'MONGODB_DB', 'SEED_EMAIL', 'SEED_PASSWORD'];
if (required.some(key => !process.env[key]))
    throw new Error('Faltan variables: complétalas directamente en .env.local. No envíes secretos por chat.');
if (!process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('https://') || !process.env.MONGODB_URI.startsWith('mongodb+srv://') || process.env.MONGODB_DB !== 'labtrace')
    throw new Error('Solo se permiten Supabase HTTPS y Atlas SRV/TLS en la base labtrace.');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const client = new MongoClient(process.env.MONGODB_URI, { tls: true, serverSelectionTimeoutMS: 10000 });
try {
    const { error: authError } = await supabase.auth.signInWithPassword({ email: process.env.SEED_EMAIL, password: process.env.SEED_PASSWORD });
    if (authError)
        throw new Error('AUTH');
    const { data: allowed, error: allowedError } = await supabase.rpc('es_autorizado');
    if (allowedError || !allowed)
        throw new Error('FORBIDDEN');
    const [{ count: labs, error: le }, { count: equipment, error: ee }] = await Promise.all([supabase.from('laboratorios').select('id', { head: true, count: 'exact' }), supabase.from('equipos').select('id', { head: true, count: 'exact' })]);
    if (le || ee)
        throw new Error('SUPABASE_READ');
    await client.connect();
    const db = client.db('labtrace');
    await db.command({ ping: 1 });
    const incidentIds = await db.collection('incidencias').distinct('equipo_id');
    incidentIds.forEach(id => uuid.parse(id));
    let orphans = 0;
    if (incidentIds.length) {
        const { data: rows, error } = await supabase.from('equipos').select('id').in('id', incidentIds);
        if (error)
            throw new Error('REFERENCES');
        const ids = new Set(rows.map(row => row.id));
        orphans = incidentIds.filter(id => !ids.has(id)).length;
    }
    const [incidents, solutions] = await Promise.all([db.collection('incidencias').countDocuments(), db.collection('soluciones').countDocuments()]);
    const missingOrigins = await db.collection('soluciones').aggregate([{ $match: { incidencia_id: { $ne: null } } }, { $lookup: { from: 'incidencias', localField: 'incidencia_id', foreignField: '_id', as: 'origin' } }, { $match: { origin: { $size: 0 } } }, { $count: 'count' }]).toArray();
    const indexes = { incidencias: (await db.collection('incidencias').listIndexes().toArray()).length, soluciones: (await db.collection('soluciones').listIndexes().toArray()).length };
    const collections = await db.listCollections().toArray();
    const validators = collections.filter(c => ['incidencias', 'soluciones'].includes(c.name)).length === 2 && collections.filter(c => ['incidencias', 'soluciones'].includes(c.name)).every(collection => collection.options?.validator?.$jsonSchema);
    const report = { fecha: new Date().toISOString(), origen: 'Servicios reales: Supabase y MongoDB Atlas', laboratorios: labs, equipos: equipment, incidencias: incidents, soluciones: solutions, equipos_huerfanos: orphans, soluciones_huerfanas: missingOrigins[0]?.count ?? 0, indices: indexes, validadores_presentes: Boolean(validators) };
    console.log(JSON.stringify(report, null, 2));
    if (process.argv.includes('--save'))
        writeFileSync('docs/evidencias/persistencia-nube.json', JSON.stringify(report, null, 2) + '\n');
    if (orphans || report.soluciones_huerfanas || !validators || labs < 2 || equipment < 40 || incidents < 6 || solutions < 3)
        throw new Error('INCOMPLETE_DEMO');
    console.log('Recuperación real y referencias de la carga DEMO verificadas. Esto no sustituye las pruebas CRUD ni RLS de extremo a extremo.');
}
catch {
    console.error('Verificación de nube NO completada. Revisa configuración, autorización, red, validadores y conteos. No se modificaron registros.');
    process.exitCode = 1;
}
finally {
    await client.close();
    await supabase.auth.signOut();
}
