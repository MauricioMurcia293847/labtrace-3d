// Limpia listas de texto sin convertir números, referencias nulas ni objetos de especificaciones.
export function normalizeForm(form) {
    return Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Array.isArray(value) ? value.map(item => String(item).trim()).filter(Boolean) : value]));
}
// Prellena una solución desde una incidencia resuelta para conservar su trazabilidad.
export function solutionDraft(defaults, incident) {
    return { ...defaults, incidencia_id: String(incident._id), titulo: incident.titulo, categoria: incident.categoria, sintomas: [String(incident.descripcion)], procedimiento: [String(incident.resolucion)] };
}
