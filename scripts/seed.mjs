// Carga demostrativa explícita: puede restablecer datos, por eso no forma parte del arranque ni de la validación visual.
import { createClient } from '@supabase/supabase-js';
import { MongoClient, ObjectId } from 'mongodb';
import { position } from '../src/domain/integration.mjs';
if (process.env.MONGODB_DB !== 'labtrace' || !process.env.MONGODB_URI?.startsWith('mongodb+srv://'))
    throw new Error('La base debe ser labtrace en Atlas dedicado.');
if (!process.env.SEED_EMAIL || !process.env.SEED_PASSWORD)
    throw new Error('Introduce la cuenta autorizada en .env.local; no en el chat.');
const supa = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const { data: auth, error: authError } = await supa.auth.signInWithPassword({ email: process.env.SEED_EMAIL, password: process.env.SEED_PASSWORD });
if (authError)
    throw new Error('No se pudo autenticar el seed.');
const { data: allowed, error: allowedError } = await supa.rpc('es_autorizado');
if (!allowed || allowedError)
    throw new Error('La cuenta debe estar autorizada.');
const client = new MongoClient(process.env.MONGODB_URI, { tls: true, serverSelectionTimeoutMS: 10000 });
try {
    await client.connect();
    const db = client.db('labtrace'), ids = [];
    for (let l = 1; l <= 2; l++) {
        const lab = { id: '10000000-0000-4000-8000-' + String(l).padStart(12, '0'), codigo: 'DEMO-LAB-' + l, nombre: 'Laboratorio demostrativo ' + l, edificio: 'Edificio DEMO', descripcion: 'Datos académicos ficticios; no corresponden a incidencias reales de UTCJ.', ancho: 16, largo: 14, filas: 4, columnas: 5 };
        const { error } = await supa.from('laboratorios').upsert(lab, { onConflict: 'id' });
        if (error)
            throw new Error('Error al insertar laboratorio: ' + error.code);
        const equipment = Array.from({ length: 20 }, (_, i) => { const id = '20000000-0000-4000-8000-' + String(l * 100 + i + 1).padStart(12, '0'); ids.push(id); return { id, laboratorio_id: lab.id, codigo: 'DEMO-PC-' + String(i + 1).padStart(2, '0'), nombre: 'Estación demostrativa ' + (i + 1), tipo: 'Computadora', marca: 'Genérica', modelo: 'Académico', especificaciones: { procesador: 'Intel Core i5', memoria: '16 GB', almacenamiento: 'SSD 512 GB' }, ...position(i, lab), rotacion: 0, estado_base: i === 3 ? 'fuera_de_servicio' : i === 7 ? 'mantenimiento' : 'operativo' }; });
        const { error: ee } = await supa.from('equipos').upsert(equipment, { onConflict: 'id' });
        if (ee)
            throw new Error('Error al insertar equipos: ' + ee.code);
    }
    const now = new Date();
    for (let i = 0; i < 6; i++) {
        const id = new ObjectId('30000000000000000000000' + (i + 1));
        const estado = ['abierta', 'en_diagnostico', 'resuelta'][i % 3], categoria = ['Hardware', 'Software', 'Redes'][i % 3];
        await db.collection('incidencias').updateOne({ _id: id }, { $setOnInsert: { equipo_id: ids[i < 3 ? 0 : i], titulo: 'DEMO · ' + categoria + ' ' + (i + 1), descripcion: 'Incidencia ficticia para demostrar el flujo de mantenimiento.', categoria, prioridad: i === 0 ? 'alta' : 'media', estado, diagnostico: 'Diagnóstico demostrativo registrado.', resolucion: estado === 'resuelta' ? 'Se verificó la conexión y se restableció la configuración.' : '', reportado_por: auth.user.id, historial: [{ fecha: now, tipo: 'reporte', descripcion: 'Carga demostrativa idempotente', usuario: auth.user.id }], created_at: now, updated_at: now, resolved_at: estado === 'resuelta' ? now : null } }, { upsert: true });
    }
    for (let i = 0; i < 3; i++) {
        const id = new ObjectId('40000000000000000000000' + (i + 1));
        await db.collection('soluciones').updateOne({ _id: id }, { $setOnInsert: { incidencia_id: i === 2 ? new ObjectId('300000000000000000000003') : null, titulo: 'DEMO · Guía de ' + ['hardware', 'software', 'redes'][i], categoria: ['Hardware', 'Software', 'Redes'][i], sintomas: ['Equipo con comportamiento inesperado'], procedimiento: ['Verificar y registrar el síntoma.', 'Revisar conexiones y configuración.', 'Aplicar la corrección y validar el resultado.'], etiquetas: ['demostracion', 'mantenimiento'], recomendaciones: 'Registrar los resultados antes de modificar configuraciones.', created_at: now, updated_at: now } }, { upsert: true });
    }
    console.log('Persistencia real completada: 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones DEMO. Reejecutar conserva los documentos existentes de MongoDB y restablece los equipos DEMO.');
}
finally {
    await client.close();
    await supa.auth.signOut();
}
