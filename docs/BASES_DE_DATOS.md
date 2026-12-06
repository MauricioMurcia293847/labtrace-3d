# Bases de datos e integración
## Estado verificado
Supabase y MongoDB Atlas son proyectos independientes académicos configurados por el responsable. Ambas conexiones reales se comprobaron. Se cargaron y recuperaron 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones DEMO; cero referencias huérfanas. Los documentos y tablas contienen datos sintéticos, no problemas reales de UTCJ.

Supabase: proyecto LabTrace, región us-east-1 y plan Free declarados por el responsable; Auth y Data API consultadas realmente. Registro público cerrado y Email habilitado. Atlas: clúster LabTrace, Free/AWS/us-east-1 y usuario readWrite restringido declarados por el responsable; autenticación TLS y operaciones sobre labtrace verificadas. No se cambiaron roles, listas de red ni tier.

## Modelo relacional
Migración: supabase/migrations/001_labtrace.sql.
- laboratorios: UUID PK, código único, nombre, edificio, descripción, dimensiones numéricas positivas, filas/columnas enteras y timestamps.
- equipos: UUID PK, laboratorio_id FK ON DELETE RESTRICT, código único por laboratorio, nombre/tipo/marca/modelo, especificaciones JSONB, posición/rotación, estado administrativo y timestamps.
- cuentas_autorizadas: UUID de Auth; RLS habilitado y sin acceso directo para anon/authenticated. La autorización se consulta por la RPC controlada es_autorizado.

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

Estados: operativo, mantenimiento, fuera_de_servicio. Dimensiones >0 y <=100; filas/columnas 1..30; rotación -360..360. UNIQUE(laboratorio_id,codigo), índices por laboratorio y estado, trigger updated_at. El servicio comprueba margen espacial de 0.8 m y protege cambios de dimensiones que dejarían estaciones fuera.

La exposición automática de tablas está desactivada. La migración concede explícitamente USAGE del esquema y CRUD de las dos tablas a authenticated; no a anon. Revoca privilegios adicionales y mantiene RLS. Las políticas usan es_autorizado; la función es SECURITY DEFINER con search_path vacío y referencias calificadas. No hay claves privilegiadas en la app.

CRUD, unicidad de equipo, FK de laboratorio y acceso a la lista de autorización se probaron realmente. La comprobación SQL de catálogo fue ejecutada por el responsable; falta confirmar su resumen global de 46.

## Modelo documental e inicialización
incidencias: ObjectId, equipo_id como UUID string, título/descripción, categoría/prioridad/estado, diagnóstico/resolución, reportante verificado, historial con fecha/tipo/descripción/usuario, BSON Date de creación/actualización y resolved_at nullable.

soluciones: ObjectId, incidencia_id ObjectId o null para artículo independiente, título, categoría, síntomas, pasos ordenados, etiquetas, recomendaciones y BSON Date.

Ambas colecciones se crearon con validación JSON Schema strict/error. Las pruebas reales de documentos incompletos devolvieron código 121. Índices observados:
- incidencias: _id_, (equipo_id,estado), categoria, (estado,created_at).
- soluciones: _id_, incidencia_id, (categoria,etiquetas), texto en titulo/sintomas/etiquetas.

El patrón UUID documental es menos estricto que Zod. La aplicación valida UUID/ObjectId, enumeraciones y límites antes de escribir. No acepta operadores de consulta del cliente. La identidad del historial procede de la sesión verificada.

### Permisos mínimos
La primera creación y los índices funcionaron con readWrite limitado a labtrace. La reinicialización compara el esquema y omite collMod si ya coincide; se repitió exitosamente con el mismo usuario.

Si una migración futura cambia un validador y devuelve código 13, utilizar una cuenta separada de inicialización con privilegios exclusivamente en labtrace, mediante MONGODB_INIT_URI temporal. La app solo lee MONGODB_URI. Aplicar la inicialización y revocar/eliminar después la credencial administrativa. No ampliar labtrace_app a atlasAdmin, readWriteAnyDatabase ni a otras bases. En esta sesión NO fue necesario usar ese mecanismo administrativo.

Durante la verificación este clúster rechazó listCollections con filtro name/$in (código 8000); listar labtrace y filtrar nombres localmente funcionó. La verificación fue corregida así; no se eludieron validadores ni permisos.

## Integración
El UUID del equipo es la referencia entre ambas fuentes. El explorador consulta laboratorio/equipos desde PostgreSQL y recupera incidencias MongoDB mediante equipo_id $in, agrupando del lado servidor. El motor recibe un modelo normalizado y desconoce detalles de persistencia.

El expediente combina laboratorio, especificaciones, incidencias y soluciones. Las sugerencias usan categoría y etiquetas de soluciones vinculadas. No se duplican nombres/especificaciones de equipos en MongoDB.

Las referencias se comprueban antes de crear incidencias y soluciones. Las soluciones vinculadas exigen incidencia existente y resuelta. Se impide borrar equipos con incidencias e incidencias con soluciones; la FK impide borrar laboratorios con equipos. Estos casos se probaron con respuestas reales 400/409.

**No hay transacciones distribuidas ni FK entre proveedores.** Hay una ventana entre comprobar y escribir; las operaciones concurrentes pueden intercalarse. Acceso directo autorizado a Supabase puede eludir comprobaciones MongoDB del servicio. No se promete atomicidad ni conciliación distribuida.

## Configuración reproducible y autorización sin sustitución global
Los proyectos actuales ya están configurados; no volver a crear otros ni reutilizar proyectos anteriores. Mantener sus cuatro variables normales en .env.local. El archivo está ignorado y no versionado.

Para una instalación nueva:
1. Crear únicamente proyectos gratuitos académicos, aplicar supabase/migrations/001_labtrace.sql desde SQL Editor del proyecto correcto y mantener RLS.
2. Desactivar registro público, mantener Email, configurar Site URL local y crear la cuenta DEMO confirmada desde Auth.
3. Autorizarla con supabase/checks/002_authorize_demo.sql.
4. Configurar Atlas dedicado, usuario readWrite para labtrace e IP local necesaria; no abrir a cualquier IP.
5. Ejecutar db:mongo, seed y verificadores.

### Corrección del incidente P0001
El script anterior repetía un UUID cero en la declaración y en la condición de seguridad. Un reemplazo global convertía ambas ocurrencias en el UUID real y la condición seguía siendo verdadera, provocando P0001.

El archivo actualizado no duplica un UUID provisional:
```sql
cuenta uuid := null; -- editar SOLO este valor
```

Asignar ahí el User UID real entre comillas. **No reemplazar texto globalmente ni modificar la condición if cuenta is null.** El script exige una cuenta existente y confirmada y usa ON CONFLICT DO NOTHING. La cuenta actual ya está autorizada: no es necesario volver a ejecutar el alta para usar la app.

supabase/checks/001_verify_labtrace.sql ahora incluye en cada fila total_comprobaciones, comprobaciones_correctas y todas_correctas. El resumen esperado es 46/46/true. Debe confirmarse en SQL Editor, sin compartir credenciales.

## Carga y verificación
```powershell
npm.cmd run db:mongo
npm.cmd run seed
npm.cmd run verify:supabase
npm.cmd run verify:cloud -- --save
```

El seed usa IDs fijos: upsert de laboratorios/equipos y $setOnInsert en MongoDB. Se ejecutó dos veces manteniendo 2/40/6/3. Restablece datos administrativos DEMO y conserva documentos MongoDB ya existentes. No utilizar para conservar cambios manuales de esos fixtures. No hay todo-o-nada entre proveedores; una carga parcial requiere reintento.

verify:cloud abre conexiones nuevas, cuenta documentos, revisa UUID/orígenes y validadores y guarda únicamente un resumen sin secretos. Después de las pruebas, los conteos 2/40/6/3 y cero huérfanos se recuperaron otra vez.

## Pruebas autenticadas y variables temporales
- SEED_EMAIL / SEED_PASSWORD: cuenta DEMO autorizada para carga y pruebas.
- RLS_TEST_EMAIL / RLS_TEST_PASSWORD: segunda cuenta confirmada que NO esté en cuentas_autorizadas, para probar la rama denegada con JWT válido. Cuenta corregida; sesión válida y denegación de RLS verificadas.
- No usar service_role, contraseñas PostgreSQL ni claves administrativas para el flujo normal.

```powershell
npm.cmd run build
npm.cmd run test:live
```

Las pruebas crean registros TEST temporales, verifican CRUD e integración y los eliminan por sus identificadores. Se mantienen los fixtures DEMO. Traces, videos y almacenamiento de sesión están desactivados.

Se verificaron acceso autorizado, rechazo anónimo, bloqueo de acceso directo a cuentas_autorizadas, API sin sesión y cierre de sesión. La segunda cuenta confirmó sesión válida y RPC false; RLS filtró lecturas y rechazó escrituras, y la API denegó su acceso. El fallo inicial invalid_credentials quedó resuelto sin autorizar la cuenta.

Retirar SEED_EMAIL/SEED_PASSWORD y RLS_TEST_* al terminar las pruebas. No se necesitan para usar la aplicación normalmente. No enviar sus valores por chat ni capturarlos.

## Evidencias y fuentes
Resultados y capturas reales están enlazados en VALIDACION.md. Las capturas de nube usan datos sintéticos persistidos; las pruebas de fallos simulan transporte solo en servidores locales y no documentan caídas reales de proveedores.

Referencias de configuración: [Data API y grants](https://supabase.com/docs/guides/api/securing-your-api), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [usuarios Atlas](https://www.mongodb.com/docs/atlas/tutorial/create-mongodb-user-for-cluster/), [acceso Atlas](https://www.mongodb.com/docs/atlas/security/quick-start/).

GitHub y Vercel siguen pendientes de autorización. No se ha aplicado una excepción amplia de red ni contratado servicios.

Las entradas y rutas UUID/ObjectId se normalizan a minúsculas para que la comparación string de MongoDB coincida con UUID de PostgreSQL. La prueba real verificó que una referencia o un ID de borrado en mayúsculas conserve la integración y la restricción por incidencias.

## Cierre de seguridad: retiro y rotación antes del despliegue
La cuarta prueba ya pasó con una cuenta autenticada sin autorización. Ahora se puede eliminar esa segunda cuenta desde Authentication > Users del proyecto LabTrace y retirar del archivo local:
- SEED_EMAIL
- SEED_PASSWORD
- RLS_TEST_EMAIL
- RLS_TEST_PASSWORD
- MONGODB_INIT_URI, si se hubiera añadido (no se necesitó en esta validación).

Conservar las cuatro variables normales de conexión y la cuenta DEMO autorizada. La aplicación no utiliza las credenciales temporales. Las pruebas/seed posteriores requerirán introducirlas otra vez; no deben trasladarse a un futuro entorno de despliegue.

Estas son instrucciones de operaciones futuras: **no se eliminaron cuentas ni se rotaron contraseñas en esta sesión**.

Antes de un despliegue autorizado:
1. Rotar la contraseña de la cuenta DEMO conservando su User UID y su fila de autorización. Hacerlo desde los controles de Auth disponibles o mediante el cliente oficial con una sesión nueva iniciada con la contraseña actual de ese usuario y auth.updateUser({password:nuevaContraseña}); no incorporar service_role. Guardar el nuevo valor directamente en el gestor local seguro y usarlo para el próximo login.
2. Cerrar todas las sesiones de esa cuenta mediante el mecanismo de Auth o signOut({scope:'global'}) con su sesión. Los JWT de acceso emitidos pueden seguir vigentes hasta expirar; no prometer revocación instantánea. No hace falta cambiar claves de firma para esta rotación.
3. En Atlas del proyecto LabTrace, editar la contraseña SCRAM de labtrace_app. Mantener readWrite exclusivamente en labtrace, la restricción al clúster y las IP autorizadas actuales.
4. Actualizar MONGODB_URI directamente en .env.local con la nueva contraseña correctamente codificada para URI y reiniciar el proceso Next.js para descartar el pool de conexiones anterior.
5. Comprobar únicamente login con la nueva contraseña y lectura del explorador con ambas fuentes. Si se usan variables de prueba temporalmente para ese control, retirarlas otra vez.
6. Cuando se autorice el despliegue, introducir las variables normales directamente en la plataforma autorizada y revisar secretos/historial. La clave publicable de Supabase no es una contraseña. Las contraseñas administrativas del proyecto no forman parte de las variables de la app.

Referencias oficiales: [Supabase: cierre de sesiones y vigencia de JWT](https://supabase.com/docs/guides/auth/signout), [Supabase: actualización de usuario](https://supabase.com/docs/reference/javascript/auth-updateuser), [Atlas: usuarios y contraseña SCRAM](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/).

## Resumen estructural de las 46 comprobaciones
1. Abrir el proyecto académico LabTrace → SQL Editor → New query.
2. Abrir el archivo local C:\dev\universidad\labtrace\supabase\checks\001_verify_labtrace.sql y ejecutar TODO su contenido como consulta de solo lectura con el rol administrativo del panel.
3. Revisar en cualquier fila estos tres campos calculados sobre el resultado completo: total_comprobaciones=46, comprobaciones_correctas=46 y todas_correctas=true. El resumen no depende de cuántas filas muestre la página del editor.
4. Si correctas es menor que total o todas_correctas=false, localizar las filas cumple=false y conservar ese resultado antes de corregir. No deshabilitar RLS para obtener true.
5. Guardar una captura de esas columnas o exportar el resultado sin credenciales y comunicar el resumen para incorporarlo al informe.

El agente no ha ejecutado esta consulta administrativa remota. Esta confirmación estructural permanece pendiente; no se confunde con las pruebas funcionales reales ya exitosas.
