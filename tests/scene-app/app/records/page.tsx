'use client';
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import {Records} from '../../../../src/components/records';
import type {Entity} from '../../../../src/types/models';
// Esta ruta solo existe en el proyecto aislado de pruebas, nunca en la aplicación publicada.
function Fixture(){const params=useSearchParams();const entity=params.get('entity')==='soluciones'?'soluciones':'incidencias';return <Records entity={entity as Entity}/>;}
export default function Page(){return <Suspense fallback={<p>Cargando prueba local…</p>}><Fixture/></Suspense>;}