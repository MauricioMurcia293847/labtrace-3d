// Los tipos describen registros persistidos y estados derivados; el estado visual no se escribe en las bases.
export type Lab = {
    id: string;
    codigo: string;
    nombre: string;
    edificio: string;
    descripcion: string;
    ancho: number;
    largo: number;
    filas: number;
    columnas: number;
};
export type Equipment = {
    id: string;
    laboratorio_id: string;
    codigo: string;
    nombre: string;
    tipo: string;
    marca: string;
    modelo: string;
    especificaciones: Record<string, unknown>;
    posicion_x: number;
    posicion_z: number;
    rotacion: number;
    estado_base: string;
    estado_visual?: string;
    incidencias_activas?: number;
};
export type RecordData = Record<string, unknown> & {
    id?: string;
    _id?: string;
};
export const entities = ['laboratorios', 'equipos', 'incidencias', 'soluciones'] as const;
export type Entity = typeof entities[number];
