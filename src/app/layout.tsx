// Define idioma, metadatos y estilos compartidos para todas las rutas.
import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'LabTrace 3D | Visualiza. Identifica. Resuelve.', description: 'Gestión académica de laboratorios e incidencias tecnológicas.' };
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) {
    return <html lang="es"><body>{children}</body></html>;
}
