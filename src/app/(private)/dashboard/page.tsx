import Link from 'next/link';
import { list } from '@/services/records';
import { integrate, colors } from '@/domain/integration.mjs';
import { Icon, Badge, DateText, label, type IconName } from '@/components/ui';
// Todos los segmentos se calculan sobre las lecturas autorizadas de ambas bases.
export default async function Dashboard() {
    const result = await Promise.all([list('laboratorios'), list('equipos'), list('incidencias')]).catch(() => null);
    if (!result)
        return <section className="page"><h1>Dashboard no disponible</h1><p className="error" role="alert">No fue posible consultar ambas bases de datos. Los totales y estados no pueden calcularse.</p></section>;
    const [labs, equipment, incidents] = result;
    const integrated = integrate(equipment, incidents), active = incidents.filter(i => i.estado !== 'resuelta');
    const states = Object.entries(colors).map(([name, color]) => ({ name, color, count: integrated.filter(e => e.estado_visual === name).length }));
    const urgent = active.filter(i => i.prioridad === 'alta' || i.prioridad === 'critica').length;
    const stats: {
        name: string;
        value: number;
        detail: string;
        icon: IconName;
        tone?: string;
    }[] = [{ name: 'Laboratorios', value: labs.length, detail: 'Espacios registrados', icon: 'building' }, { name: 'Equipos', value: equipment.length, detail: 'Estaciones de trabajo', icon: 'monitor' }, { name: 'Incidencias activas', value: active.length, detail: urgent + ' de prioridad alta o crítica', icon: 'alert', tone: 'warning' }, { name: 'Incidencias resueltas', value: incidents.length - active.length, detail: 'Atenciones completadas', icon: 'check', tone: 'positive' }];
    let offset = 0;
    return <section className="page dashboard-page"><div className="page-heading"><div><p className="eyebrow">PANORAMA GENERAL</p><h1>Tu laboratorio, en perspectiva</h1><p>Identifica lo que necesita atención y da seguimiento a cada equipo.</p></div><Link className="button" href="/explorador"><Icon name="cube" size={18}/>Abrir explorador 3D<Icon name="arrow" size={17}/></Link></div><div className="stats">{stats.map(stat => <article className={'stat-card ' + (stat.tone ?? '')} key={stat.name}><div className="stat-top"><span>{stat.name}</span><span className="stat-icon"><Icon name={stat.icon}/></span></div><strong>{stat.value}</strong><small>{stat.detail}</small></article>)}</div>
 {urgent > 0 && <Link href="/incidencias" className="attention-banner"><Icon name="alert"/><span><strong>{urgent} {urgent === 1 ? 'incidencia requiere' : 'incidencias requieren'} atención prioritaria</strong><small>Consulta las incidencias de prioridad alta y crítica que siguen activas.</small></span><Icon name="arrow"/></Link>}
 <div className="dashboard-grid"><article className="record-card state-chart"><div className="section-heading"><div><p className="eyebrow">DISPONIBILIDAD ADMINISTRATIVA</p><h2>Estado de los equipos</h2></div><Icon name="monitor"/></div><div className="donut-layout"><div className="donut"><svg viewBox="0 0 160 160" role="img" aria-label={states.map(s => s.count + ' ' + label(s.name)).join(', ')}><circle cx="80" cy="80" r="62" fill="none" stroke="#243142" strokeWidth="15"/>{states.filter(s => s.count > 0).map(s => {
        const part = equipment.length ? s.count / equipment.length * 100 : 0;
        const start = offset;
        offset += part;
        return <circle key={s.name} cx="80" cy="80" r="62" pathLength="100" fill="none" stroke={s.color} strokeWidth="15" strokeDasharray={`${part} ${100 - part}`} strokeDashoffset={-start} transform="rotate(-90 80 80)"/>;
    })}</svg><div className="donut-center"><strong>{equipment.length}</strong><small>equipos</small></div></div><div className="chart-legend">{states.map(s => <div key={s.name}><span><i style={{ background: s.color }}/>{label(s.name)}</span><strong>{s.count}</strong></div>)}</div></div><p className="footnote">Estado base combinado con incidencias activas; no es telemetría.</p></article>
 <article className="record-card"><div className="section-heading"><div><p className="eyebrow">INCIDENCIAS REGISTRADAS</p><h2>Por categoría</h2></div><Icon name="grid"/></div><div className="bar-chart">{['Hardware', 'Software', 'Redes', 'Periféricos', 'Otros'].map(category => {
        const count = incidents.filter(i => i.categoria === category).length;
        return <div className="bar-row" key={category}><div><span>{category}</span><strong>{count}</strong></div><div className="bar-track" role="img" aria-label={`${category}: ${count} de ${incidents.length}`}><span style={{ width: (incidents.length ? count / incidents.length * 100 : 0) + '%' }}/></div></div>;
    })}</div></article>
 <article className="record-card"><div className="section-heading"><div><p className="eyebrow">ATENCIÓN PENDIENTE</p><h2>Por prioridad</h2></div><Icon name="alert"/></div><div className="bar-chart">{['critica', 'alta', 'media', 'baja'].map(priority => {
        const count = active.filter(i => i.prioridad === priority).length;
        return <div className="bar-row" key={priority}><div><Badge value={priority}/><strong>{count}</strong></div><div className={'bar-track priority-' + priority} role="img" aria-label={`${label(priority)}: ${count} activas`}><span style={{ width: (active.length ? count / active.length * 100 : 0) + '%' }}/></div></div>;
    })}</div>{!active.length && <p>Sin incidencias pendientes.</p>}</article>
 <article className="record-card activity-card"><div className="section-heading"><div><p className="eyebrow">SEGUIMIENTO</p><h2>Actividad reciente</h2></div><Link href="/incidencias">Ver todas <Icon name="arrow" size={15}/></Link></div><div className="activity-list">{incidents.slice(0, 5).map(i => <div className="activity" key={String(i._id)}><span className="activity-icon"><Icon name={i.estado === 'resuelta' ? 'check' : 'alert'} size={17}/></span><div><strong>{String(i.titulo)}</strong><small><DateText value={i.updated_at}/></small></div><Badge value={String(i.estado)}/></div>)}{!incidents.length && <div className="empty compact"><Icon name="clock"/><p>La actividad aparecerá aquí al registrar una incidencia.</p></div>}</div></article></div><p className="footnote">Información obtenida de Supabase y MongoDB Atlas. Vista limitada a 1,000 registros por entidad.</p></section>;
}
