'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui';
// La pantalla envía las credenciales intactas; Supabase decide si son válidas.
export default function Login() {
    const [error, setError] = useState(''), [busy, setBusy] = useState(false);
    const router = useRouter();
    return <main className="login"><section className="login-intro"><div className="brand"><span className="brand-mark"><Icon name="cube" size={28}/></span><span>LabTrace <b>3D</b></span></div><div className="eyebrow">GESTIÓN DE LABORATORIOS UNIVERSITARIOS</div><h1>Visualiza.<br />Identifica.<br /><span>Resuelve.</span></h1><p>Una perspectiva más clara de tus laboratorios. Cada equipo, cada incidencia y cada solución, en un mismo espacio.</p><div className="login-blueprint" aria-hidden="true"><div className="blueprint-room">{Array.from({ length: 12 }, (_, i) => <span key={i}><i /></span>)}</div><div className="blueprint-caption"><span className="status-dot"/>DEL ESPACIO FÍSICO A UNA VISIÓN COMPARTIDA</div></div><small>UNIA · Desarrollo académico · LabTrace 3D</small></section><section className="login-access"><form onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            const data = new FormData(e.currentTarget);
            try {
                const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(data)) });
                const result = await r.json();
                if (!r.ok)
                    throw new Error(result.error);
                router.push('/explorador');
                router.refresh();
            }
            catch (e) {
                setError(e instanceof Error ? e.message : 'No se pudo establecer la conexión. Intenta nuevamente.');
            }
            finally {
                setBusy(false);
            }
        }}><div className="login-form-icon"><Icon name="shield" size={25}/></div><div className="eyebrow">ACCESO A LA PLATAFORMA</div><h2>Bienvenido a tu laboratorio</h2><p>Inicia sesión con tu cuenta autorizada para continuar.</p><label>Correo electrónico<input name="email" type="email" placeholder="nombre@ejemplo.com" autoComplete="username" required disabled={busy}/></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" required disabled={busy}/></label>{error && <p role="alert" className="error">{error}</p>}<button disabled={busy}>{busy ? 'Verificando…' : 'Iniciar sesión'}<Icon name="arrow" size={18}/></button><div className="login-security"><Icon name="shield" size={16}/><span>Sesión protegida por Supabase Auth.<br />El acceso requiere autorización.</span></div></form><small>Visualiza. Identifica. Resuelve.</small></section></main>;
}
