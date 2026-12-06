import {MongoClient} from 'mongodb';
import {initialize} from './mongo-schema.mjs';
if(process.env.MONGODB_DB!=='labtrace'||!process.env.MONGODB_URI?.startsWith('mongodb+srv://')) throw new Error('Configura un clúster Atlas dedicado y MONGODB_DB=labtrace.');
const client=new MongoClient(process.env.MONGODB_URI,{tls:true,serverSelectionTimeoutMS:10000});
try{await client.connect();await initialize(client.db('labtrace'));console.log('Validadores e índices aplicados realmente en labtrace.');}finally{await client.close();}
