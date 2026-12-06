// Bloquea borrados que dejarían incidencias o soluciones sin origen.
export function deletionConflict(entity, count) {
    if (count === 0)
        return null;
    if (entity === 'equipos')
        return 'El equipo tiene incidencias asociadas.';
    if (entity === 'incidencias')
        return 'La incidencia tiene soluciones vinculadas.';
    return null;
}
// Solo una atención resuelta puede convertirse en procedimiento asociado.
export function solutionReferenceValid(incident) {
    return incident !== null && incident !== undefined && incident.estado === 'resuelta';
}
