import {NextRequest} from 'next/server';
import {entities,type Entity} from '@/types/models';
import {save,remove,list} from '@/services/records';
import {respond,origin,body} from '@/services/http';
import {AppError} from '@/auth/session';
export const runtime='nodejs';
type Context={params:Promise<{entity:string;id:string}>};
async function params(context:Context){const p=await context.params;if(!entities.includes(p.entity as Entity)) throw new AppError(404,'Recurso no encontrado.');return {...p,entity:p.entity as Entity};}
export async function GET(request:NextRequest,context:Context){return respond(async()=>{const p=await params(context),rows=await list(p.entity),record=rows.find(r=>String(r.id??r._id)===p.id);if(!record) throw new AppError(404,'Registro no encontrado.');return record;});}
export async function PUT(request:NextRequest,context:Context){return respond(async()=>{origin(request);const p=await params(context);return save(p.entity,await body(request),p.id);});}
export async function DELETE(request:NextRequest,context:Context){return respond(async()=>{origin(request);const p=await params(context);await remove(p.entity,p.id);return {ok:true};});}
