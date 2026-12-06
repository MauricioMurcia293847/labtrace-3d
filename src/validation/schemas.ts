import { z } from 'zod';
// Login accepts existing credentials; password policy belongs to Supabase Auth.
export const loginSchema = z.object({ email: z.email().max(254), password: z.string().min(1) }).strict();
const text = z.string().trim().min(1).max(200), description = z.string().trim().max(10000);
// Unifica mayúsculas/minúsculas antes de comparar UUID SQL con referencias string en MongoDB.
export const uuid = z.uuid().transform(value => value.toLowerCase()), objectId = z.string().regex(/^[a-f\d]{24}$/i).transform(value => value.toLowerCase());
export const categories = ['Hardware', 'Software', 'Redes', 'Periféricos', 'Otros'] as const;
export const schemas = {
    laboratorios: z.object({ codigo: text, nombre: text, edificio: text, descripcion: description, ancho: z.number().positive().max(100), largo: z.number().positive().max(100), filas: z.number().int().min(1).max(30), columnas: z.number().int().min(1).max(30) }).strict(),
    equipos: z.object({ laboratorio_id: uuid, codigo: text, nombre: text, tipo: text, marca: text, modelo: text, especificaciones: z.record(z.string().max(100), z.union([z.string().max(500), z.number(), z.boolean()])), posicion_x: z.number().min(-50).max(50), posicion_z: z.number().min(-50).max(50), rotacion: z.number().min(-360).max(360), estado_base: z.enum(['operativo', 'mantenimiento', 'fuera_de_servicio']) }).strict(),
    incidencias: z.object({ equipo_id: uuid, titulo: text, descripcion: description.min(5), categoria: z.enum(categories), prioridad: z.enum(['baja', 'media', 'alta', 'critica']), estado: z.enum(['abierta', 'en_diagnostico', 'resuelta']), diagnostico: description, resolucion: description }).strict().refine(v => v.estado !== 'resuelta' || v.resolucion.length >= 5, { message: 'La resolución requiere al menos 5 caracteres.', path: ['resolucion'] }),
    soluciones: z.object({ incidencia_id: objectId.nullable(), titulo: text, categoria: z.enum(categories), sintomas: z.array(text).min(1).max(30), procedimiento: z.array(text).min(1).max(50), etiquetas: z.array(text).max(30), recomendaciones: description }).strict()
};
