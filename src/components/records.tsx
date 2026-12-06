'use client';
import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import type { Entity, RecordData } from '@/types/models';
import { normalizeForm, solutionDraft } from '@/domain/forms.mjs';
import { Icon, Badge, label, DateText, type IconName } from './ui';
const defaults: Record<Entity, RecordData> = {
    laboratorios: { codigo: '', nombre: '', edificio: '', descripcion: '', ancho: 14, largo: 12, filas: 4, columnas: 5 },
    equipos: { laboratorio_id: '', codigo: '', nombre: '', tipo: 'Computadora', marca: '', modelo: '', especificaciones: { procesador: '', memoria: '', almacenamiento: '' }, posicion_x: 0, posicion_z: 0, rotacion: 0, estado_base: 'operativo' },
    incidencias: { equipo_id: '', titulo: '', descripcion: '', categoria: 'Hardware', prioridad: 'media', estado: 'abierta', diagnostico: '', resolucion: '' },
    soluciones: { incidencia_id: null, titulo: '', categoria: 'Hardware', sintomas: [], procedimiento: [], etiquetas: [], recomendaciones: '' }
};
const titles = { laboratorios: 'Laboratorios', equipos: 'Equipos', incidencias: 'Incidencias', soluciones: 'Base de conocimiento' };
const descriptions = { laboratorios: 'Organiza los espacios donde sucede el aprendizaje.', equipos: 'Consulta las estaciones y sus especificaciones técnicas.', incidencias: 'Del primer reporte a la resolución, cada atención cuenta.', soluciones: 'Conserva lo aprendido. Encuentra respuestas para la siguiente incidencia.' };
const entityIcons: Record<Entity, IconName> = { laboratorios: 'building', equipos: 'monitor', incidencias: 'alert', soluciones: 'book' };
const options: Record<string, string[]> = { categoria: ['Hardware', 'Software', 'Redes', 'Periféricos', 'Otros'], prioridad: ['baja', 'media', 'alta', 'critica'], estado: ['abierta', 'en_diagnostico', 'resuelta'], estado_base: ['operativo', 'mantenimiento', 'fuera_de_servicio'] };
const fieldNames: Record<string, string> = { codigo: 'Código', titulo: 'Título', descripcion: 'Descripción', equipo_id: 'Equipo', laboratorio_id: 'Laboratorio', incidencia_id: 'Incidencia de origen', posicion_x: 'Posición X (m)', posicion_z: 'Posición Z (m)', rotacion: 'Rotación (grados)', ancho: 'Ancho (m)', largo: 'Largo (m)', diagnostico: 'Diagnóstico', resolucion: 'Resolución', sintomas: 'Síntomas', especificaciones: 'Especificaciones técnicas' };
const fieldLabel = (key: string) => fieldNames[key] ?? label(key);
const strings = (value: unknown) => Array.isArray(value) ? value.map(String) : [];
// Todas las pantallas comparten los errores controlados de la API; no interpretan un fallo como éxito.
export async function api(url: string, init?: RequestInit) {
    const response = await fetch(url, init);
    const data = await response.json();
    if (!response.ok)
        throw new Error(data.error ?? 'No se pudo completar la operación.');
    return data;
}
function Dialog({ children, onClose, busy }: {
    children: ReactNode;
    onClose: () => void;
    busy: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const opener = useRef<HTMLElement | null>(null);
    useEffect(() => {
        opener.current ??= document.activeElement as HTMLElement;
        if (ref.current && !ref.current.open)
            ref.current.showModal();
        return () => {
            opener.current?.focus();
        };
    }, []);
    return <dialog ref={ref} className="modal-dialog" aria-label="Formulario de registro" onCancel={e => {
            if (busy)
                e.preventDefault();
        }} onClose={onClose}>{children}</dialog>;
}
// Se renderizan los campos permitidos por entidad; los metadatos del servidor nunca se editan.
export function Records({ entity }: {
    entity: Entity;
}) {
    const params = useSearchParams(), router = useRouter();
    const [rows, setRows] = useState<RecordData[]>([]), [refs, setRefs] = useState<RecordData[]>([]), [form, setForm] = useState<RecordData | null>(() => entity === 'incidencias' && params.get('equipo') ? { ...defaults.incidencias, equipo_id: params.get('equipo') } : null), [editing, setEditing] = useState<string>(), [query, setQuery] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [filter, setFilter] = useState('');
    const load = useCallback(() => api('/api/' + entity).then((items: RecordData[]) => {
        setRows(items);
        setError('');
    }).catch((e: Error) => setError(e.message)).finally(() => setLoading(false)), [entity]);
    useEffect(() => {
        void load();
        const reference = entity === 'equipos' ? 'laboratorios' : entity === 'incidencias' ? 'equipos' : entity === 'soluciones' ? 'incidencias' : null;
        if (reference)
            api('/api/' + reference).then((items: RecordData[]) => {
                setRefs(items);
                const id = params.get('incidencia');
                if (entity === 'soluciones' && id) {
                    const source = items.find(row => row._id === id && row.estado === 'resuelta');
                    if (source) {
                        setEditing(undefined);
                        setForm(solutionDraft(defaults.soluciones, source));
                    }
                }
            }).catch(e => setError(e.message));
    }, [entity, load, params]);
    function edit(row?: RecordData) {
        setError('');
        setNotice('');
        setEditing(row ? String(row.id ?? row._id) : undefined);
        setForm(row ? Object.fromEntries(Object.keys(defaults[entity]).map(key => [key, row[key]])) : { ...defaults[entity] });
    }
    const visible = rows.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase()) && (!filter || row.estado === filter || row.estado_base === filter || row.categoria === filter));
    return <section className="page"><div className="page-heading"><div><p className="eyebrow">{entity === 'soluciones' ? 'APRENDIZAJE COMPARTIDO' : 'GESTIÓN DEL LABORATORIO'}</p><h1>{titles[entity]}</h1><p>{descriptions[entity]}</p></div><button onClick={() => edit()}><Icon name="plus" size={17}/>Crear registro</button></div>
 {error && !form && <div role="alert" className="error">{error}<button className="secondary" onClick={load}>Reintentar</button></div>}{notice && <p role="status" className="success"><Icon name="check" size={17}/> {notice}</p>}
 <div className="toolbar"><div className="search-field"><Icon name="search" size={18}/><input aria-label="Buscar registros" placeholder={entity === 'soluciones' ? 'Buscar por título, síntoma o etiqueta…' : 'Buscar por código, título o descripción…'} value={query} onChange={e => setQuery(e.target.value)}/></div><select aria-label="Filtrar registros" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todos los registros</option>{(entity === 'incidencias' ? options.estado : entity === 'equipos' ? options.estado_base : entity === 'soluciones' ? options.categoria : []).map(value => <option key={value} value={value}>{label(value)}</option>)}</select><span>{visible.length} {visible.length === 1 ? 'registro' : 'registros'}</span></div>
 {loading ? <div className="empty" role="status"><Icon name={entityIcons[entity]} size={30}/><p>Cargando registros…</p></div> : <div className="record-grid">{visible.map(row => <article className="record-card" key={String(row.id ?? row._id)}><div className="record-card-header"><span className="card-icon"><Icon name={entityIcons[entity]}/></span>{entity === 'incidencias' ? <Badge value={String(row.prioridad)}/> : <span className="eyebrow">{String(row.codigo ?? 'ARTÍCULO TÉCNICO')}</span>}</div><h2>{String(row.nombre ?? row.titulo)}</h2><div className="record-tags">{!!(row.estado ?? row.estado_base) && <Badge value={String(row.estado ?? row.estado_base)}/>} {!!row.categoria && <span className="tag category-tag">{String(row.categoria)}</span>}</div><p className="card-description">{String(row.descripcion ?? row.recomendaciones ?? row.modelo ?? 'Sin descripción adicional.')}</p>
 {entity === 'laboratorios' && <dl className="spec-list"><div><dt>Edificio</dt><dd>{String(row.edificio)}</dd></div><div><dt>Dimensiones</dt><dd>{String(row.ancho)} × {String(row.largo)} m</dd></div><div><dt>Distribución</dt><dd>{String(row.filas)} filas · {String(row.columnas)} columnas</dd></div></dl>}
 {entity === 'equipos' && <dl className="spec-list"><div><dt>Marca / modelo</dt><dd>{String(row.marca)} {String(row.modelo)}</dd></div><div><dt>Tipo</dt><dd>{String(row.tipo)}</dd></div>{Object.entries((row.especificaciones ?? {}) as Record<string, unknown>).map(([key, value]) => <div key={key}><dt>{fieldLabel(key)}</dt><dd>{String(value)}</dd></div>)}</dl>}
 {entity === 'incidencias' && <><small><Icon name="clock" size={12}/> <DateText value={row.updated_at}/></small><details className="record-details"><summary>Ver diagnóstico y resolución</summary><h3>Diagnóstico</h3><p>{String(row.diagnostico || 'Pendiente de diagnóstico.')}</p><h3>Resolución</h3><p>{String(row.resolucion || 'Sin resolución registrada.')}</p></details></>}
 {entity === 'soluciones' && <><div className="record-tags">{strings(row.etiquetas).map((tag, index) => <span className="tag" key={index}>{tag}</span>)}</div><details className="record-details"><summary>Consultar procedimiento · {strings(row.procedimiento).length} pasos</summary><h3>Síntomas</h3><ul>{strings(row.sintomas).map((symptom, index) => <li key={index}>{symptom}</li>)}</ul><ol className="steps">{strings(row.procedimiento).map((step, index) => <li key={index}>{step}</li>)}</ol>{!!row.recomendaciones && <><h3>Recomendaciones</h3><p>{String(row.recomendaciones)}</p></>}</details></>}
 <div className="card-actions"><button className="secondary" disabled={busy} onClick={() => edit(row)}><Icon name="edit" size={14}/>Editar</button><button className="danger" disabled={busy} onClick={async () => {
                    if (!confirm('¿Eliminar «' + String(row.nombre ?? row.titulo ?? row.codigo) + '»? La acción no puede deshacerse.'))
                        return;
                    setBusy(true);
                    try {
                        await api('/api/' + entity + '/' + (row.id ?? row._id), { method: 'DELETE' });
                        setNotice('Registro eliminado.');
                        await load();
                    }
                    catch (e) {
                        setError((e as Error).message);
                    }
                    finally {
                        setBusy(false);
                    }
                }}><Icon name="trash" size={14}/>Eliminar</button>{entity === 'laboratorios' && <a href={'/explorador?laboratorio=' + row.id}>Explorar<Icon name="arrow" size={14}/></a>}{entity === 'equipos' && <a href={'/expediente/' + row.id}>Expediente<Icon name="arrow" size={14}/></a>}{entity === 'incidencias' && row.estado === 'resuelta' && <button className="secondary" onClick={() => router.push('/soluciones?incidencia=' + row._id)}>Crear solución</button>}</div></article>)}</div>}
 {!loading && !visible.length && <div className="empty"><Icon name={entityIcons[entity]} size={32}/><h2>No hay registros para mostrar</h2><p>{query || filter ? 'Ajusta la búsqueda o el filtro para encontrar otros resultados.' : 'Los registros aparecerán aquí cuando se creen.'}</p></div>}
 {form && <Dialog busy={busy} onClose={() => setForm(null)}><form className="modal" onSubmit={async (e) => {
                e.preventDefault();
                if (busy)
                    return;
                setBusy(true);
                setError('');
                try {
                    await api('/api/' + entity + (editing ? '/' + editing : ''), { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(normalizeForm(form)) });
                    setForm(null);
                    setNotice('Registro guardado correctamente.');
                    await load();
                }
                catch (e) {
                    setError((e as Error).message);
                }
                finally {
                    setBusy(false);
                }
            }}><div className="page-heading"><div><p className="eyebrow">{titles[entity]}</p><h2>{editing ? 'Editar' : 'Crear'} registro</h2></div><button type="button" className="secondary" disabled={busy} onClick={() => setForm(null)}><Icon name="close" size={15}/>Cerrar</button></div>{error && <p role="alert" className="error">{error}</p>}<div className="form-grid"><p className="form-help">{entity === 'incidencias' ? 'Selecciona la estación, describe el problema y define su prioridad. El diagnóstico y la resolución pueden completarse durante la atención.' : entity === 'soluciones' ? 'Organiza los síntomas y los pasos del procedimiento. Escribe un elemento por línea.' : 'Completa los datos del registro. Las relaciones y restricciones se verifican al guardar.'}</p>
 {Object.entries(form).map(([key, value]) => {
                const reference = ['laboratorio_id', 'equipo_id', 'incidencia_id'].includes(key);
                return <label className={['descripcion', 'diagnostico', 'resolucion', 'recomendaciones', 'especificaciones', 'procedimiento', 'sintomas'].includes(key) ? 'wide' : undefined} key={key}>{fieldLabel(key)}{reference ? <select required={key !== 'incidencia_id'} value={String(value ?? '')} disabled={busy || (key === 'equipo_id' && !!editing)} onChange={e => {
                            const next = { ...form, [key]: e.target.value || null };
                            if (key === 'incidencia_id') {
                                const source = refs.find(row => row._id === e.target.value);
                                if (source) {
                                    next.titulo = source.titulo;
                                    next.categoria = source.categoria;
                                    next.sintomas = [String(source.descripcion)];
                                    next.procedimiento = [String(source.resolucion)];
                                }
                            }
                            setForm(next);
                        }}><option value="">Seleccionar {key === 'incidencia_id' ? '(opcional)' : ''}</option>{refs.filter(row => key !== 'incidencia_id' || row.estado === 'resuelta').map(row => <option key={String(row.id ?? row._id)} value={String(row.id ?? row._id)}>{String(row.codigo ?? row.titulo)} · {String(row.nombre ?? row.estado ?? '')}</option>)}</select> : options[key] ? <select disabled={busy} value={String(value)} onChange={e => setForm({ ...form, [key]: e.target.value })}>{options[key].map(option => <option key={option} value={option}>{label(option)}</option>)}</select> : Array.isArray(value) ? <textarea disabled={busy} placeholder="Un elemento por línea" value={value.join('\n')} onChange={e => setForm({ ...form, [key]: e.target.value.split('\n') })}/> : typeof value === 'object' && value !== null ? <textarea disabled={busy} aria-label="Especificaciones en JSON" defaultValue={JSON.stringify(value, null, 2)} onChange={e => {
                            try {
                                setForm({ ...form, [key]: JSON.parse(e.target.value) });
                                e.target.setCustomValidity('');
                            }
                            catch {
                                e.target.setCustomValidity('Escribe un objeto JSON válido.');
                            }
                        }}/> : ['descripcion', 'diagnostico', 'resolucion', 'recomendaciones'].includes(key) ? <textarea disabled={busy} maxLength={10000} value={String(value ?? '')} onChange={e => setForm({ ...form, [key]: e.target.value })}/> : <input required disabled={busy} maxLength={200} type={typeof value === 'number' ? 'number' : 'text'} step="any" value={String(value ?? '')} onChange={e => setForm({ ...form, [key]: typeof value === 'number' ? Number(e.target.value) : e.target.value })}/>}</label>;
            })}</div>
 <div className="modal-footer">{entity === 'equipos' && <button type="button" className="secondary" disabled={busy} onClick={async () => {
                    const lab = refs.find(row => row.id === form.laboratorio_id);
                    if (!lab) {
                        setError('Selecciona un laboratorio.');
                        return;
                    }
                    try {
                        const existing = await api('/api/equipos');
                        const count = existing.filter((row: RecordData) => row.laboratorio_id === lab.id).length;
                        const { position } = await import('@/domain/integration.mjs');
                        setForm({ ...form, ...position(count, lab) });
                    }
                    catch (e) {
                        setError((e as Error).message);
                    }
                }}>Calcular posición inicial</button>}<button disabled={busy}>{busy ? 'Guardando…' : 'Guardar registro'}<Icon name="check" size={16}/></button></div></form></Dialog>}
 </section>;
}
