export const colors = { operativo: '#34d399', incidencia: '#fb6075', mantenimiento: '#fbbf24', fuera_de_servicio: '#94a3b8', desconocido: '#a78bfa' };
// La falta de Atlas produce estado desconocido; una incidencia nunca oculta una baja administrativa.
export function visualState(base, incidents) {
    if (incidents === null)
        return 'desconocido';
    if (base === 'fuera_de_servicio')
        return 'fuera_de_servicio';
    if (incidents.some(i => i.estado !== 'resuelta'))
        return 'incidencia';
    if (base === 'mantenimiento')
        return 'mantenimiento';
    return base === 'operativo' ? 'operativo' : 'desconocido';
}
/**
 * @template {{id:string,estado_base:string}} T
 * @param {T[]} equipment
 * @param {{equipo_id:string,estado:string}[]} incidents
 * @returns {(T & {incidencias_activas:number,estado_visual:string})[]}
 */
// Agrupa las incidencias una sola vez por UUID para evitar recorrerlas por cada estación.
export function integrate(equipment, incidents) {
    const map = new Map();
    for (const i of incidents) {
        const group = map.get(i.equipo_id) ?? [];
        group.push(i);
        map.set(i.equipo_id, group);
    }
    return equipment.map(e => {
        const list = map.get(e.id) ?? [];
        return { ...e, incidencias_activas: list.filter(i => i.estado !== 'resuelta').length, estado_visual: visualState(e.estado_base, list) };
    });
}
// Distribuye nuevas estaciones en una cuadrícula; no mueve los equipos que ya están guardados.
export function position(index, lab) {
    const col = index % lab.columnas, row = Math.floor(index / lab.columnas);
    if (row >= lab.filas)
        throw new Error('La distribución está llena.');
    return { posicion_x: (col + 1) * lab.ancho / (lab.columnas + 1) - lab.ancho / 2, posicion_z: (row + 1) * lab.largo / (lab.filas + 1) - lab.largo / 2 };
}
