import { redirect } from 'next/navigation';
import { session, AppError } from '@/auth/session';
import { Shell } from '@/components/shell';
export const dynamic = 'force-dynamic';
// Protege todas las rutas hijas y diferencia sesión ausente de conexión no verificable.
export default async function PrivateLayout({ children }: {
    children: React.ReactNode;
}) {
    try {
        await session();
    }
    catch (e) {
        if (e instanceof AppError && e.status === 401)
            redirect('/login');
        return <main className="setup"><h1>LabTrace 3D</h1><h2>Conexión pendiente</h2><p>Configura Supabase, las cuentas autorizadas y las variables de entorno. No se pueden verificar los datos.</p><a href="/login">Ir a iniciar sesión</a></main>;
    }
    return <Shell>{children}</Shell>;
}
