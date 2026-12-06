import 'server-only';
import {supabase} from '@/data/supabase';
export class AppError extends Error{constructor(public status:number,message:string){super(message);}}
export async function session(){
 const db=await supabase();const {data,error}=await db.auth.getUser();
 if(error||!data.user) throw new AppError(401,'Inicia sesión con una cuenta autorizada.');
 const {data:allowed,error:denied}=await db.rpc('es_autorizado');
 if(denied||!allowed) throw new AppError(403,'Esta cuenta no está autorizada.');
 return {db,user:data.user};
}