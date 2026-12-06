import 'server-only';
import { MongoClient } from 'mongodb';
const cache = globalThis as typeof globalThis & {
    labtraceMongo?: Promise<MongoClient>;
};
// Reutiliza el pool entre solicitudes; si falla la conexión, permite un intento posterior.
export async function mongo() {
    const uri = process.env.MONGODB_URI;
    if (!uri?.startsWith('mongodb+srv://') || process.env.MONGODB_DB !== 'labtrace')
        throw new Error('CONFIG');
    cache.labtraceMongo ??= new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000, tls: true }).connect().catch(e => {
        cache.labtraceMongo = undefined;
        throw e;
    });
    return (await cache.labtraceMongo).db('labtrace');
}
