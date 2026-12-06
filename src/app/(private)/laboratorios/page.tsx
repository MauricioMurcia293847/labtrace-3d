// Delega laboratorios al componente común para conservar los mismos formularios, errores y operaciones CRUD.
import { Suspense } from 'react';
import { Records } from '@/components/records';
export default function Page() {
    return <Suspense fallback={<p>Cargando…</p>}><Records entity="laboratorios"/></Suspense>;
}
