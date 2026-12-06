// Inicialización de esquema e índices: se ejecuta por decisión expresa, no al consultar ni al abrir la aplicación.
import { MongoClient } from 'mongodb';
import { initialize } from './mongo-schema.mjs';
// Credencial separada y opcional SOLO para inicialización; la app nunca la utiliza.
const uri = process.env.MONGODB_INIT_URI || process.env.MONGODB_URI;
if (process.env.MONGODB_DB !== 'labtrace' || !uri?.startsWith('mongodb+srv://'))
    throw new Error('Configura Atlas dedicado y MONGODB_DB=labtrace.');
let client;
try {
    client = new MongoClient(uri, { tls: true, serverSelectionTimeoutMS: 10000 });
    await client.connect();
    await initialize(client.db('labtrace'));
    console.log('Validadores e índices aplicados realmente en labtrace.');
}
catch (error) {
    if (error.code === 13)
        console.error('Inicialización bloqueada por privilegios administrativos. Utiliza una credencial de inicialización separada MONGODB_INIT_URI, limitada a labtrace; no amplíes la cuenta de aplicación.');
    else
        console.error('Inicialización no completada. Código de servicio: ' + (Number.isInteger(error.code) ? error.code : 'no_disponible') + '. No se muestran detalles privados.');
    process.exitCode = 1;
}
finally {
    await client?.close();
}
