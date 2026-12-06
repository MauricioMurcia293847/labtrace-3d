# Bases de datos e integración
## PostgreSQL / Supabase
laboratorios conserva identidad, código único, dimensiones y distribución. equipos contiene atributos administrativos, especificaciones JSONB, transformación espacial y FK laboratorio_id. UUID como PK, timestamps con zona horaria y trigger updated_at. Unicidad de (laboratorio_id,codigo). FK ON DELETE RESTRICT impide borrar laboratorios con equipos. Índices por laboratorio y estado.

```mermaid
erDiagram
 laboratorios ||--o{ equipos : contiene
 laboratorios {
 uuid id PK
 text codigo UK
 numeric ancho
 numeric largo
 integer filas
 integer columnas
 }
 equipos {
 uuid id PK
 uuid laboratorio_id FK
 text codigo
 jsonb especificaciones
 text estado_base
 numeric posicion_x
 numeric posicion_z
 }
```

Estados administrativos: operativo, mantenimiento, fuera_de_servicio. Dimensiones >0 y <=100; filas/columnas 1..30; rotación -360..360. El servicio comprueba margen espacial de 0.8 m antes de guardar equipos o reducir dimensiones. La base no replica toda esa validación espacial.

cuentas_autorizadas es una tercera tabla auxiliar cerrada a anon/authenticated. es_autorizado es SECURITY DEFINER con search_path vacío y acceso restringido; comprueba el UUID de Auth. RLS de las dos tablas permite operaciones exclusivamente a cuentas autorizadas. Registro público debe desactivarse manualmente en el proyecto nuevo.

## MongoDB Atlas
incidencias almacena documentos con equipo_id (UUID string), categoría, prioridad, estado, diagnóstico, resolución, identidad verificada del reportante, historial con BSON Date y responsable UUID, timestamps y resolved_at. soluciones almacena artículo, síntomas, pasos ordenados, etiquetas, recomendaciones y referencia ObjectId opcional a incidencia.

Validadores JSON Schema estrictos y additionalProperties:false en documentos raíz. Índices:
- incidencias: (equipo_id,estado), categoria, (estado,created_at).
- soluciones: incidencia_id, (categoria,etiquetas), texto en titulo/sintomas/etiquetas.

El esquema de MongoDB complementa la validación Zod. El patrón de UUID del validador documental es menos estricto que Zod; la aplicación valida UUID antes de escribir. Historial actualizado mediante $push y usuario de la sesión verificada, nunca mediante identidad libre del cliente.

## Distribución de responsabilidad
Relaciones administrativas estables y restricciones locales → PostgreSQL.
Incidencias, eventos variables y procedimientos reutilizables → MongoDB.
No se copian nombres ni especificaciones de equipos a MongoDB. El UUID string enlaza ambas fuentes. Las fechas MongoDB se serializan como ISO al responder JSON, conservando BSON Date en almacenamiento.

El expediente combina equipo y laboratorio, incidencias históricas y activas, soluciones vinculadas y otras de la misma categoría. Relación por etiquetas aún pendiente.

## Integridad y concurrencia
Antes de crear incidencia se verifica existencia del equipo. El equipo de una incidencia existente es inmutable. Antes de guardar una solución vinculada se comprueba que la incidencia exista y esté resuelta. Al borrar equipo se consulta si hay cualquier incidencia, incluso resuelta; al borrar incidencia se consulta si hay soluciones vinculadas. Un laboratorio con equipos está protegido por FK real en PostgreSQL.

Estas comprobaciones entre servicios NO son claves foráneas ni transacciones distribuidas. Dos operaciones concurrentes pueden intercalarse entre verificación y escritura. No hay garantía de atomicidad entre PostgreSQL y MongoDB. Para esta demostración se requiere operación administrativa controlada; una versión con alta concurrencia requeriría coordinación y conciliación adicionales. No se implementó esa garantía.

El módulo src/domain/constraints.mjs está preparado y probado pero su refactor de integración no se pudo aplicar. El servicio contiene sus propias comprobaciones equivalentes, aún no ejecutadas frente a servicios reales.

## Inicialización reproducible
1. Ejecutar migración SQL versionada (transacción, IF NOT EXISTS, políticas y triggers recreables).
2. Crear cuentas de demostración y autorizarlas.
3. Configurar usuario Atlas limitado a labtrace y permitir IP académica requerida.
4. Ejecutar npm.cmd run db:mongo con permisos para collMod/createCollection/createIndex en esta base.
5. Cambiar a credencial de ejecución mínima readWrite, si fue necesaria una de inicialización separada.
6. Ejecutar npm.cmd run seed con cuenta autorizada.

La migración inicial es repetible sobre el esquema esperado; no es una herramienta automática de reparación de esquemas divergentes. El seed no realiza borrado masivo. IDs demostrativos estables, upsert SQL y $setOnInsert MongoDB. Una carga parcial entre proveedores debe reintentarse; no se promete todo-o-nada.

## Seguridad y configuración pendiente
URI MongoDB solo en servidor, TLS activado. Supabase por HTTPS y clave publicable; RLS limita acceso. .env.local y variantes excluidas de Git. No se configuró ningún servicio ni se utilizaron credenciales de proyectos previos. No hay evidencias de nube, excepciones de red aplicadas ni servicios facturables contratados.
