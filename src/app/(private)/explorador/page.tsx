// Suspense cubre la lectura de parámetros; el motor WebGL se carga únicamente en el navegador.
import { Suspense } from 'react';
import { Explorer } from '@/components/explorer';
export default function Page() {
    return <Suspense fallback={<p>Cargando…</p>}><Explorer /></Suspense>;
}
