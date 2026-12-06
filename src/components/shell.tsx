'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
const links=[['/dashboard','◫','Dashboard'],['/laboratorios','▦','Laboratorios'],['/explorador','⬡','Explorador 3D'],['/equipos','▣','Equipos'],['/incidencias','◉','Incidencias'],['/soluciones','▤','Base de conocimiento']];
export function Shell({children}:{children:React.ReactNode}){
 const pathname=usePathname(),router=useRouter();
 return <div className="shell"><aside className="sidebar"><Link href="/explorador" className="brand"><span className="logo">⬡</span><span>LabTrace <b>3D</b><small>VISUALIZA. IDENTIFICA. RESUELVE.</small></span></Link><p className="eyebrow">ESPACIO DE TRABAJO</p><nav>{links.map(([href,icon,label])=><Link className={pathname===href?'active':''} href={href} key={href}><span>{icon}</span>{label}</Link>)}</nav><div className="sidebar-bottom"><p>UNIA · Proyecto académico</p><small>UTCJ / ITDMN11 · v1.0.0</small><button onClick={async()=>{await fetch('/api/auth',{method:'DELETE'});router.push('/login');router.refresh();}}>Cerrar sesión</button></div></aside><main className="workspace"><header className="topbar"><span>LABTRACE / <b>CONTROL DE LABORATORIOS</b></span><span className="pill">Acceso autorizado</span></header>{children}</main></div>;
}