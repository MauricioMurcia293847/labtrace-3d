'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon, type IconName } from './ui';
const links: [
    string,
    IconName,
    string
][] = [['/dashboard', 'dashboard', 'Dashboard'], ['/laboratorios', 'building', 'Laboratorios'], ['/explorador', 'cube', 'Explorador 3D'], ['/equipos', 'monitor', 'Equipos'], ['/incidencias', 'alert', 'Incidencias'], ['/soluciones', 'book', 'Base de conocimiento']];
// El menú conserva enlaces reales: funciona con teclado y mantiene la ruta activa.
export function Shell({ children }: {
    children: React.ReactNode;
}) {
    const pathname = usePathname(), router = useRouter();
    const [error, setError] = useState(''), [busy, setBusy] = useState(false);
    return <div className="shell"><a className="skip-link" href="#contenido">Saltar al contenido</a><aside className="sidebar"><Link href="/explorador" className="brand"><span className="brand-mark"><Icon name="cube" size={26}/></span><span>LabTrace <b>3D</b><small>VISUALIZA. IDENTIFICA. RESUELVE.</small></span></Link><p className="eyebrow nav-caption">ESPACIO DE TRABAJO</p><nav aria-label="Navegación principal">{links.map(([href, icon, text]) => <Link aria-current={pathname.startsWith(href) ? 'page' : undefined} className={pathname.startsWith(href) ? 'active' : ''} href={href} key={href}><Icon name={icon}/><span>{text}</span>{pathname.startsWith(href) && <span className="nav-indicator"/>}</Link>)}</nav><div className="sidebar-bottom"><div className="workspace-card"><Icon name="building"/><div><strong>Espacio académico</strong><small>UNIA · UTCJ / ITDMN11</small></div></div>{error && <p role="alert" className="error">{error}</p>}<button className="logout-button" disabled={busy} onClick={async () => {
            setBusy(true);
            setError('');
            try {
                const response = await fetch('/api/auth', { method: 'DELETE' });
                if (!response.ok)
                    throw new Error();
                router.push('/login');
                router.refresh();
            }
            catch {
                setError('No se pudo cerrar la sesión. Intenta nuevamente.');
                setBusy(false);
            }
        }}><Icon name="logout"/>{busy ? 'Cerrando sesión…' : 'Cerrar sesión'}</button></div></aside><main id="contenido" className="workspace" tabIndex={-1}><header className="topbar"><span>LABTRACE <span className="breadcrumb-divider">/</span> <b>{links.find(([href]) => pathname.startsWith(href))?.[2] ?? 'Expediente técnico'}</b></span><span className="session-status"><Icon name="shield" size={15}/>Acceso autorizado</span></header>{children}</main></div>;
}
