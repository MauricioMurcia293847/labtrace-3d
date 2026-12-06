import '../../../src/app/globals.css';
// Contenedor de pruebas del motor; no forma parte de las rutas de producción.
export default function Layout({ children }: {
    children: React.ReactNode;
}) { return <html lang="es"><body style={{ margin: 0, background: '#0d1829', color: 'white' }}>{children}</body></html>; }
