import type { CSSProperties } from 'react';
// Un solo trazo y tamaño mantiene la iconografía consistente sin cargar bibliotecas.
const paths = {
    dashboard: 'M3 3h7v7H3z M14 3h7v11h-7z M3 14h7v7H3z M14 18h7v3h-7z',
    building: 'M4 21V5l8-3 8 3v16 M2 21h20 M8 8h1 M15 8h1 M8 12h1 M15 12h1 M10 21v-5h4v5',
    cube: 'm12 3 9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5',
    monitor: 'M3 4h18v12H3z M12 16v4 M8 21h8',
    alert: 'm12 3 10 18H2z M12 9v5 M12 17v1',
    book: 'M12 5v16 M12 5C8 2 3 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-3-2-7-2-10 1Z',
    arrow: 'M4 12h16 M14 6l6 6-6 6', plus: 'M12 5v14 M5 12h14',
    search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    refresh: 'M20 8a8 8 0 0 0-14-3L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M16 16h5v5',
    logout: 'M9 4H4v16h5 M10 12h11 M17 8l4 4-4 4',
    check: 'm5 12 4 4L19 6', clock: 'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    close: 'm6 6 12 12 M18 6 6 18', edit: 'm16 3 5 5-13 13H3v-5z M13 6l5 5',
    trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
    shield: 'm12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6z m-4 10 3 3 5-6',
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    zoomIn: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M6 10h8 M10 6v8',
    zoomOut: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M6 10h8',
    rotate: 'M3 10a9 9 0 1 1 2 9 M3 4v6h6', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: {
    name: IconName;
    size?: number;
}) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]}/></svg>;
}
const names: Record<string, string> = { operativo: 'Operativo', incidencia: 'Con incidencias', mantenimiento: 'Mantenimiento', fuera_de_servicio: 'Fuera de servicio', desconocido: 'Desconocido', abierta: 'Abierta', en_diagnostico: 'En diagnóstico', resuelta: 'Resuelta', critica: 'Crítica', alta: 'Alta', media: 'Media', baja: 'Baja' };
export const label = (value: string) => names[value] ?? value.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase());
export function Badge({ value, color }: {
    value: string;
    color?: string;
}) {
    return <span className={'badge badge-' + value} style={color ? { '--badge-color': color } as CSSProperties : undefined}><span className="status-dot"/>{label(value)}</span>;
}
export function DateText({ value }: {
    value: unknown;
}) {
    const date = new Date(String(value));
    return <time dateTime={Number.isNaN(date.getTime()) ? undefined : date.toISOString()}>{Number.isNaN(date.getTime()) ? 'Fecha no disponible' : date.toLocaleString('es-MX', { timeZone: 'America/Ojinaga', dateStyle: 'medium', timeStyle: 'short' })}</time>;
}
