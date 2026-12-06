# Bases de datos e integración
## Modelo relacional
PostgreSQL/Supabase conserva la información administrativa estable:
- laboratorios: UUID, código único, nombre, edificio, descripción, dimensiones, filas/columnas y timestamps.
- equipos: UUID, FK al laboratorio, código único dentro de su laboratorio, datos del equipo, especificaciones JSONB, posición/rotación, estado administrativo y timestamps.
- cuentas_autorizadas: UUID de Supabase Auth; tabla auxiliar cerrada a clientes para habilitar cuentas de demostración.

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

Estados: operativo, mantenimiento, fuera_de_servicio. Dimensiones positivas hasta 100; filas/columnas 1..30; rotación -360..360. UNIQUE(laboratorio_id,codigo), índices por laboratorio/estado y FK ON DELETE RESTRICT. El trigger mantiene updated_at. El servicio valida margen de 0.8 m y evita reducir dimensiones dejando equipos fuera.

RLS permite operaciones solo a usuarios autenticados cuyo UUID existe en cuentas_autorizadas. es_autorizado es SECURITY DEFINER con search_path vacío, referencias calificadas y ejecución restringida. Las cuentas no pueden agregarse a sí mismas a la lista.

Migración: supabase/migrations/001_labtrace.sql. Se puede repetir sobre el esquema esperado; no repara automáticamente esquemas divergentes.

## Modelo documental
incidencias: ObjectId, equipo_id UUID string, título, descripción, categoría, prioridad, estado, diagnóstico, resolución, reportante verificado, historial de eventos, BSON Date de creación/actualización y resolved_at nullable.

soluciones: ObjectId, incidencia_id ObjectId o null para artículos independientes, título, categoría, síntomas, pasos ordenados, etiquetas, recomendaciones y fechas BSON.

Validadores JSON Schema estrictos y restricciones Zod en la aplicación. Índices:
- incidencias: (equipo_id,estado), categoría y (estado,created_at).
- soluciones: incidencia_id, (categoria,etiquetas), índice de texto en título/síntomas/etiquetas.

El buscador visible filtra los registros recuperados; todavía no utiliza búsqueda paginada del lado servidor. El índice de texto queda preparado.

El patrón UUID documental es menos estricto que Zod. Los operadores de consulta están construidos por el servidor; no se aceptan operadores arbitrarios del cliente. El historial añade fecha, tipo, descripción y UUID de la sesión verificada.

## Integración y límites
El UUID del equipo enlaza ambas bases. El explorador obtiene laboratorio/equipos y consulta incidencias con un solo filtro equipo_id $in. Agrupa del lado servidor, calcula estados y entrega datos normalizados. El expediente incluye laboratorio, especificaciones, incidencias, soluciones vinculadas y sugerencias por categoría o etiquetas de soluciones vinculadas.

No se duplican nombres/especificaciones de equipos en MongoDB. Los eventos flexibles y procedimientos reutilizables justifican el modelo documental; las relaciones administrativas y restricciones locales justifican PostgreSQL.

Antes de crear incidencia se verifica equipo existente; el equipo de una incidencia es inmutable. Las soluciones vinculadas requieren incidencia existente y resuelta. Se impide eliminar equipo con cualquier incidencia e incidencia con soluciones vinculadas. La FK PostgreSQL impide borrar laboratorio con equipos.

**Las comprobaciones entre proveedores no son claves foráneas ni transacciones distribuidas.** Hay una ventana de concurrencia entre comprobar y escribir. Acceso SQL directo autorizado también puede eludir comprobaciones MongoDB. No se promete atomicidad entre PostgreSQL y MongoDB ni se implementa conciliación distribuida en el MVP.

## Configuración de los proyectos nuevos
Estado actual: proyectos y credenciales ausentes. Los pasos de plataforma requieren cuenta académica/autenticación. No se utilizarán recursos anteriores ni empresariales.

### 1. Preparar variables locales
Crear .env.local a partir de .env.example solamente si no existe. Completarlo directamente en el editor; no pegar secretos en chat ni capturas. Node/Next lo cargan localmente. Mantener MONGODB_DB=labtrace.

La clave Supabase es publicable; no utilizar service_role. La contraseña administrativa PostgreSQL del proyecto no es necesaria para este cliente.

### 2. Crear Supabase LabTrace
1. En una cuenta/organización exclusivamente académica, crear un proyecto NUEVO llamado LabTrace con plan Free disponible. Revisar que la interfaz no exija pago. Si la capacidad gratuita está agotada, detener la creación sin tocar proyectos ajenos ni contratar capacidad.
2. Elegir región adecuada para el trabajo académico y guardar la contraseña administrativa directamente en un gestor seguro.
3. En SQL Editor del proyecto nuevo, ejecutar el contenido exacto de supabase/migrations/001_labtrace.sql.
4. En Authentication, deshabilitar registro de nuevos usuarios. Mantener correo/contraseña como proveedor.
5. Crear una cuenta de demostración desde la administración de Auth y confirmar su correo mediante el mecanismo de la plataforma. No usar datos personales de estudiantes/docentes.
6. Copiar su UUID e insertar desde SQL Editor:

```sql
insert into public.cuentas_autorizadas(usuario_id)
values ('UUID-REAL-DE-LA-CUENTA-DE-AUTH')
on conflict do nothing;
```

El texto anterior es un marcador que debe sustituirse; no es un UUID válido. La cuenta se administra en el proyecto propio, no mediante una clave privilegiada publicada.

7. Copiar Project URL y publishable key del panel Connect/API a NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local. Configurar Site URL local http://localhost:3000. No agregar URL de despliegue inexistente.
8. Verificar en el panel las dos tablas, la FK, unicidad y RLS. La cuenta de demostración debe aparecer en Auth y en cuentas_autorizadas.

La disponibilidad del plan y sus límites se comprueban en la cuenta, no se da por garantizada. Referencias oficiales: [Next.js con Supabase](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [facturación](https://supabase.com/docs/guides/platform/billing-on-supabase), [preguntas sobre límites](https://supabase.com/docs/guides/platform/billing-faq).

### 3. Crear MongoDB Atlas labtrace
1. En cuenta/organización académica, crear proyecto NUEVO LabTrace y clúster Free/M0 disponible. No seleccionar Flex, Dedicated ni opciones facturables.
2. En Network Access del proyecto NUEVO, permitir solamente la IP pública necesaria para desarrollo. No tocar listas de proyectos anteriores. No agregar 0.0.0.0/0 ni una excepción amplia sin autorización específica.
3. Crear usuario de ejecución con rol readWrite restringido a la base labtrace; sin roles para otras bases.
4. Para inicializar/reaplicar validadores, utilizar temporalmente un usuario de inicialización con dbAdmin exclusivamente en labtrace, o privilegios equivalentes limitados (collMod, creación de colecciones/índices y listado). No utilizar atlasAdmin ni readWriteAnyDatabase.
5. Obtener la URI de conexión del driver Node.js. Colocar la contraseña directamente en .env.local con los caracteres especiales codificados para URI. Usar mongodb+srv y TLS. No enviarla al chat.
6. Con la credencial de inicialización en MONGODB_URI ejecutar npm.cmd run db:mongo.
7. Sustituir MONGODB_URI por la credencial de ejecución readWrite y revocar/eliminar la cuenta temporal de inicialización si ya no se necesita. Los datos de la aplicación se limitan a labtrace.
8. Verificar en Data Explorer incidencias y soluciones, validadores e índices. Si el comando falla, no declarar inicialización completa.

Referencias oficiales: [clúster gratuito](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/), [usuarios de base de datos](https://www.mongodb.com/docs/atlas/tutorial/create-mongodb-user-for-cluster/), [acceso de red y usuarios](https://www.mongodb.com/docs/atlas/security/quick-start/).

No se ha configurado conectividad Vercel–Atlas. Esa revisión pertenece a una etapa posterior autorizada; no justifica ampliar ahora la red.

### 4. Carga DEMO y recuperación real
Agregar temporalmente SEED_EMAIL y SEED_PASSWORD de la cuenta autorizada en .env.local. Ejecutar, cuando existan proyectos y permisos:

```powershell
npm.cmd run seed
npm.cmd run verify:cloud
npm.cmd run dev
```

El seed usa IDs estables y datos ficticios. Objetivos: 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones. SQL usa upsert; MongoDB usa $setOnInsert. Reejecutarlo restablece equipos/laboratorios DEMO, conserva documentos MongoDB ya existentes y no hace borrado masivo. Una carga parcial entre proveedores debe reintentarse; no hay todo-o-nada.

verify:cloud consulta PostgreSQL y Atlas realmente, valida autorización, cuenta registros, comprueba referencias y validadores y devuelve solo un resumen sin credenciales. Detecta carga incompleta respecto a esos mínimos. No sustituye CRUD/RLS ni las pruebas de la interfaz. Retirar las credenciales de seed después.

Estos comandos no se han ejecutado con servicios reales en esta sesión. Su código se comprobó sintácticamente; no se presentan como evidencia de persistencia.

### 5. Evidencias a obtener después
- Crear, consultar, editar y borrar un registro de prueba por entidad desde la aplicación.
- Recuperarlo tras recargar y comprobar el resultado en la plataforma correspondiente.
- Mostrar el vínculo UUID y el cambio visual por incidencias, incluida la existencia de varias activas.
- Probar las restricciones de eliminación y el rechazo de escritura sin sesión o sin autorización.
- Capturar tablas/RLS e índices/validadores sin mostrar claves ni URI.
- Registrar resultados reales en VALIDACION.md antes de marcar cumplidos los criterios de nube.
