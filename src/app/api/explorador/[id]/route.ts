import {NextRequest} from 'next/server';
import {explore} from '@/services/records';
import {respond} from '@/services/http';
export const runtime='nodejs';
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){return respond(async()=>explore((await params).id));}
