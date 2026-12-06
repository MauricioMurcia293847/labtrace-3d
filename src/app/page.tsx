// La entrada dirige al flujo existente; el layout privado verifica la sesión antes de mostrar datos.
import { redirect } from 'next/navigation';
export default function Home() {
    redirect('/explorador');
}
