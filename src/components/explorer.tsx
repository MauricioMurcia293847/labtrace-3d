'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from './records';
import { Icon, Badge, label } from './ui';
import type { Lab, Equipment } from '@/types/models';
import { colors } from '@/domain/integration.mjs';
const Scene = dynamic(() => import('@/engine/scene'), { ssr: false, loading: () => <div className="empty" role="status">Cargando motor tridimensional…</div> });
// Se descartan respuestas antiguas cuando cambia el aula para no mezclar sus equipos.
export function Explorer() {
    const params = useSearchParams();
    const [labs, setLabs] = useState<Lab[]>([]), [id, setId] = useState(params.get('laboratorio') ?? ''), [data, setData] = useState<{
        laboratorio: Lab;
        equipos: Equipment[];
    } | null>(null), [error, setError] = useState(''), [selected, setSelected] = useState<string>(), [view, setView] = useState('3d'), [loading, setLoading] = useState(true), [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let current = true;
        api('/api/laboratorios').then((rows: Lab[]) => {
            if (!current)
                return;
            setLabs(rows);
            setId(value => value || rows[0]?.id || '');
            if (!rows.length)
                setLoading(false);
        }).catch(e => {
            if (current) {
                setError(e.message);
                setLoading(false);
            }
        });
        return () => {
            current = false;
        };
    }, []);
    useEffect(() => {
        if (!id)
            return;
        let current = true;
        api('/api/explorador/' + id).then(result => {
            if (current) {
                setData(result);
                setSelected(undefined);
                setError('');
                setLoading(false);
            }
        }).catch(e => {
            if (current) {
                setError(e.message);
                setData(null);
                setLoading(false);
            }
        });
        return () => {
            current = false;
        };
    }, [id, refresh]);
    const equipment = data?.equipos.find(e => e.id === selected);
    return <section className="page explorer-page"><div className="page-heading"><div><p className="eyebrow">EL ESPACIO, BAJO UNA NUEVA PERSPECTIVA</p><h1>Explorador <span>3D</span></h1><p>Recorre el laboratorio. Selecciona una estación y conoce su estado.</p></div><div className="view-toggle" role="group" aria-label="Representación del laboratorio"><button aria-pressed={view === '3d'} className={view === '3d' ? '' : 'secondary'} onClick={() => setView('3d')}><Icon name="cube" size={16}/>Vista 3D</button><button aria-pressed={view === 'list'} className={view === 'list' ? '' : 'secondary'} onClick={() => setView('list')}><Icon name="grid" size={16}/>Listado</button></div></div><div className="toolbar"><select aria-label="Laboratorio" value={id} onChange={e => {
        setLoading(true);
        setData(null);
        setSelected(undefined);
        setId(e.target.value);
    }}><option value="" disabled>Selecciona un laboratorio</option>{labs.map(l => <option value={l.id} key={l.id}>{l.codigo} · {l.nombre}</option>)}</select><button className="secondary" disabled={loading || !id} onClick={() => {
        setLoading(true);
        setData(null);
        setRefresh(n => n + 1);
    }}><Icon name="refresh" size={15}/>Actualizar datos</button><span className="source">Supabase + MongoDB Atlas</span></div>
 {error && <p className="error" role="alert">{error} Los estados de los equipos son desconocidos mientras no puedan consultarse ambas fuentes.</p>}
 {loading ? <div className="empty" role="status"><Icon name="cube" size={34}/><h2>Preparando el laboratorio</h2><p>Consultando ambas bases de datos…</p></div> : data ? <><div className="explorer-layout"><div className="scene-panel"><div className="scene-header"><div><Icon name="building" size={18}/><strong>{data.laboratorio.nombre}</strong></div><small>{data.equipos.length} estaciones · {data.laboratorio.ancho} × {data.laboratorio.largo} m</small></div>{view === '3d' ? <Scene key={data.laboratorio.id} lab={data.laboratorio} equipment={data.equipos} selected={selected} onSelect={setSelected}/> : <div className="equipment-grid" aria-label="Listado accesible de equipos">{data.equipos.map(e => <button className="equipment-tile secondary" aria-pressed={e.id === selected} key={e.id} onClick={() => setSelected(e.id)}><Icon name="monitor" size={29}/><strong>{e.codigo}</strong><Badge value={e.estado_visual ?? 'desconocido'}/><small>{e.incidencias_activas ?? 0} incidencias activas</small></button>)}</div>}</div><aside className="context-panel" aria-label="Información del equipo seleccionado"><div className="selected-heading"><p className="eyebrow">ESTACIÓN SELECCIONADA</p><span className="card-icon"><Icon name="monitor"/></span></div>{equipment ? <><h2>{equipment.codigo}</h2><p>{equipment.nombre}</p><Badge value={equipment.estado_visual ?? 'desconocido'}/><div className="context-summary"><span>Incidencias activas</span><strong>{equipment.incidencias_activas ?? 0}</strong></div><dl className="spec-list"><div><dt>Marca / modelo</dt><dd>{equipment.marca} {equipment.modelo}</dd></div>{Object.entries(equipment.especificaciones).map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd>{String(v)}</dd></div>)}</dl><Link className="button" href={'/incidencias?equipo=' + equipment.id}><Icon name="plus" size={16}/>Levantar reporte</Link><Link className="button secondary" href={'/expediente/' + equipment.id}>Consultar expediente<Icon name="arrow" size={15}/></Link><p className="footnote">El reporte quedará asociado a esta estación.</p></> : <div className="selection-empty"><span><Icon name="monitor" size={38}/></span><h3>Cada equipo tiene una historia</h3><p>Selecciona una estación para consultar sus especificaciones, revisar su expediente o levantar un reporte.</p></div>}</aside></div><div className="legend" aria-label="Estados de los equipos">{Object.entries(colors).map(([name, color]) => <span key={name}><i style={{ background: color }}/>{label(name)}</span>)}</div><p className="footnote">Los colores combinan el estado administrativo y las incidencias registradas. No representan telemetría en tiempo real. El listado ofrece los mismos datos sin WebGL.</p></> : !error && <div className="empty"><Icon name="building" size={32}/><h2>Tu primer laboratorio está por comenzar</h2><p>Crea un laboratorio y agrega sus estaciones para explorarlo.</p><Link href="/laboratorios">Administrar laboratorios <Icon name="arrow" size={15}/></Link></div>}
 </section>;
}
