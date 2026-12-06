import {NextRequest} from 'next/server';
import {z} from 'zod';
import {supabase} from '@/data/supabase';
import {authFailureStatus} from '@/domain/auth-errors.mjs';
import {session,AppError} from '@/auth/session';
import {respond,body,origin} from '@/services/http';
export const runtime='nodejs';
export async function POST(request:NextRequest){return respond(async()=>{
 origin(request);const input=z.object({email:z.email().max(254),password:z.string().min(8).max(128)}).strict().parse(await body(request));
 const db=await supabase();const {error}=await db.auth.signInWithPassword(input);
 if(error){const status=authFailureStatus(error);throw new AppError(status,status===503?'Supabase no está disponible. Intenta nuevamente más tarde.':'Correo o contraseña incorrectos.');}
 try{await session();}catch(e){await db.auth.signOut();throw e;}
 return {ok:true};
});}
export async function DELETE(request:NextRequest){return respond(async()=>{origin(request);await (await supabase()).auth.signOut();return {ok:true};});}
