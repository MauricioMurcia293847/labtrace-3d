# Validación e informe consolidado
UNIA-001 — LabTrace 3D · 5 de diciembre de 2026, America/Ojinaga · Versión objetivo 1.0.0.
Responsable académico: Mauricio Antonio Murcia Aquino · UTCJ · ITDMN11 · Base de Datos en la Nube.

## 1. Estado general
**Aplicación local conectada y probada contra Supabase y MongoDB Atlas reales.** Los datos son sintéticos DEMO persistidos en nube; no corresponden a incidencias reales de UTCJ. No hay despliegue público ni repositorio remoto.

Se conservaron la arquitectura y el código existentes. No se deshabilitaron RLS/TLS, no se modificaron ACL ni configuración global y no se ampliaron permisos ni acceso de red de Atlas.

## 2. Conexiones y persistencia
| Fuente | Verificación ejecutada | Conteo final real |
|---|---|---:|
| Supabase / laboratorios | Sesión real, lectura y CRUD | 2 |
| Supabase / equipos | Sesión real, lectura y CRUD | 40 |
| Supabase / cuentas_autorizadas | RPC devuelve true; acceso directo protegido | Sin enumeración de usuarios |
| Atlas / incidencias | TLS, autenticación, validación e índices; CRUD | 6 |
| Atlas / soluciones | TLS, autenticación, validación e índices; CRUD | 3 |

Los conteos finales se recuperaron con clientes nuevos después de limpiar los registros temporales. Cero equipos huérfanos en incidencias y cero soluciones con origen inexistente. Hay 4 índices por colección, incluido _id. Ambas colecciones tienen validación strict/error y rechazaron documentos inválidos con código 121.

La carga se ejecutó dos veces: se mantuvieron 2/40/6/3. La inicialización también se repitió con éxito con la cuenta de aplicación limitada a labtrace. No se necesitó una cuenta administrativa.

Evidencias de lectura real: [persistencia-nube.json](evidencias/persistencia-nube.json), [seguridad-nube.json](evidencias/seguridad-nube.json), [supabase-conectividad.json](evidencias/supabase-conectividad.json).

## 3. CRUD y restricciones
Se creó un laboratorio temporal y una estación sintética, se consultaron y editaron. Se crearon dos incidencias, se actualizaron diagnóstico/estado/resolución, y se creó una solución desde el formulario prellenado de una incidencia resuelta. Se consultó y editó esa solución. Finalmente se eliminaron los registros y se comprobó GET 404 en las cuatro entidades.

Resultados:
- Código duplicado de equipo: 409.
- Equipo con laboratorio inexistente: 400.
- Incidencia con equipo inexistente: 400.
- Solución con incidencia inexistente: 400.
- Borrar laboratorio con equipos: 409 (FK PostgreSQL).
- Borrar equipo con incidencias: 409.
- Borrar incidencia con solución vinculada: 409.
- Borrados permitidos: 200 y consulta posterior 404.

La limpieza se limita a los identificadores temporales creados por la prueba. No se borraron colecciones ni datos ajenos. Los registros DEMO base permanecen con sus conteos esperados.

Evidencia: [crud-integracion-nube.json](evidencias/crud-integracion-nube.json).

## 4. Autenticación y RLS
Verificado:
- Login real por API y cookies, navegación a páginas privadas y recarga.
- Cuenta DEMO autorizada: es_autorizado=true y acceso a sus tablas.
- API sin sesión: 401 en lectura y creación.
- Cierre de sesión: API vuelve a rechazar lectura con 401.
- Anon no puede SELECT/INSERT en laboratorios: 42501.
- Cuenta autenticada no puede consultar ni insertar directamente en cuentas_autorizadas: 42501.
- Registro público deshabilitado y Email habilitado, consultados realmente en Auth.
- Las variables permanecen en .env.local, ignorado y no versionado; no se mostraron sus valores.

**Bloqueado antes de evaluar RLS:** el responsable creó una segunda cuenta y proporcionó RLS_TEST_EMAIL/RLS_TEST_PASSWORD. El intento real de login devolvió HTTP 400 / invalid_credentials. Se verificó que ambas variables existen, que el correo difiere de DEMO y que no se detectó un comentario # sin comillas en esa contraseña. Se solicitó corregir las credenciales en Auth/.env.local y se excluyó esa prueba de nuevas ejecuciones hasta confirmación. No es evidencia de fallo de RLS: no se obtuvo una sesión válida. El escenario está implementado. El rechazo anónimo no sustituye esa rama de RLS para authenticated. Tampoco se ha probado una renovación de cookie tras vencimiento prolongado.

El responsable ejecutó el chequeo SQL de políticas/permisos y reportó 46 filas con las visibles en true. El agente no ejecutó ese catálogo mediante credenciales administrativas. El script actualizado incluye total_comprobaciones, comprobaciones_correctas y todas_correctas para que el primer resultado permita confirmar las 46 sin depender de paginación.

## 5. Integración y explorador
Se verificó el vínculo UUID entre equipos PostgreSQL e incidencias MongoDB. El laboratorio DEMO 1 devuelve 20 estaciones; su distribución visual real es:
- 16 operativas.
- 2 con incidencias activas.
- 1 en mantenimiento.
- 1 fuera de servicio.

La consulta se agrupa por los UUID del laboratorio; no hace una consulta por equipo. El expediente recupera las tres incidencias del equipo DEMO seleccionado y las soluciones pertinentes.

En el ciclo temporal:
1. Operativo sin incidencias → verde.
2. Dos incidencias activas → rojo.
3. Resolver una → permanece rojo, una activa.
4. Resolver ambas → verde.
5. Administración en mantenimiento, sin activas → amarillo.
6. Reabrir una → rojo.
7. Administración fuera de servicio, con activa → gris.
8. Resolver esa incidencia → permanece gris.

Se probó renderizado WebGL del laboratorio real con 20 estaciones, selección mediante el selector, panel contextual, listado alternativo y recuperación después de recargar. El clic geométrico y los controles de cámara también se verifican con el mismo motor en la prueba local aislada. No se midieron FPS ni se certificó hardware de baja capacidad.

![Explorador con registros reales](evidencias/nube-explorador-3d.png)

Figura 1. Interfaz local conectada a Supabase y Atlas. Datos DEMO sintéticos realmente persistidos.

![Expediente del ciclo](evidencias/nube-expediente-ciclo.png)

Figura 2. Historial, resolución y solución del ciclo temporal, capturados antes de limpiar esos registros.

## 6. Errores de conexión
Se probaron fallos controlados en servidores locales separados, sin modificar las plataformas:
- Atlas: URI deliberadamente inalcanzable solo para el servidor de prueba. Integración y borrado devuelven 503; el equipo permanece en la base sana. La interfaz muestra estado desconocido/error y no dibuja una escena verde.
- Supabase: fallo de transporte inyectado solo en proceso de prueba. Sesión y login devuelven 503; la interfaz muestra conexión pendiente.

Estos casos verifican manejo de fallos, no documentan una caída real de los proveedores. TLS, RLS, credenciales e IP autorizada no se alteraron.

Evidencia: [fallos-controlados.json](evidencias/fallos-controlados.json), capturas nube-error-atlas-controlado.png y nube-error-supabase-controlado.png.

## 7. Pruebas ejecutadas
| Comando | Resultado final ejecutado |
|---|---|
| npm test | 37 pruebas, 37 pasan |
| npm run typecheck | Pasa |
| npm run lint | Pasa |
| npm run test:browser | 12 pasan, sin servicios reales, incluido motor aislado |
| npm run build | Pasa, configuración real, rutas de producción generadas |
| npm run test:live | 3 escenarios pasan; cuarta prueba bloqueada antes de evaluar RLS por invalid_credentials |
| npm run verify:supabase | Sesión/autorización reales y conteos 2/40 |
| npm run verify:cloud -- --save | Conteos 2/40/6/3, cero huérfanos y validadores presentes |
| npm run db:mongo | Primera inicialización y repetición exitosas |
| npm run check:supabase -- --save | HTTPS, clave publicable, exclusión Git y registro público cerrado |
| npm run audit:secrets | Pasa; sin patrones sensibles detectados en archivos e historial revisados |

Las pruebas live desactivan trace/video y no guardan storageState. La autenticación se realiza por API para evitar contraseñas en capturas. Los resultados regenerables están en test-results/live-results.json y browser-results.json, excluidos de Git.

Las primeras ejecuciones permitieron corregir una consulta de metadata rechazada por Atlas (listCollections con filtro $in, código 8000) y un selector de pruebas de textarea. El estado final exitoso no oculta esos fallos iniciales. La comprobación de Atlas se cambió a listar dentro de labtrace y filtrar nombres localmente.

## 8. Arquitectura, versiones y archivos
Monolito modular Next.js App Router. Node 24.12.0, npm 11.6.2, Git 2.52.0.windows.1. Next 16.5.0, React 19.3.1, Fiber 9.8.2, Drei 10.7.9, Three 0.182.0, Supabase JS 2.120.0/SSR 0.12.7, MongoDB 7.10.0, Zod 4.6.7, TypeScript 5.9.3, Tailwind 4.3.5 y Playwright 1.65.2. Resolución en package-lock.json.

Cambios de esta etapa: tests/live/cloud.spec.ts, playwright.live.config.ts, scripts/fault-supabase.mjs, src/domain/auth-errors.mjs, clasificación de errores de sesión/login, inicialización MongoDB idempotente, verificación de nube y scripts SQL de comprobación/autorización.

## 9. Matriz académica
| Criterio | Estado y evidencia |
|---|---|
| Aplicación gráfica y organización modular | Implementado y compilado; páginas privadas reales y 3D verificados |
| Dos tablas Supabase, estructura y relación | Datos/CRUD/FK/unicidad verificados; catálogo de 46 requiere confirmación global del responsable |
| Dos colecciones MongoDB | Creación, validación, índices, CRUD y recuperación reales verificados |
| Persistencia en ambas nubes | Verificada con datos DEMO y clientes nuevos |
| Integración en una aplicación | UUID, expediente, estados y ciclo completo verificados |
| Autenticación y seguridad | Autorizado/anon/API verificados; rama de segunda cuenta bloqueada por autenticación de prueba |
| Buenas prácticas y pruebas | Tipos/lint/build/unitarias/navegador/locales y nube ejecutadas |
| Evidencias y fundamentos técnicos | Capturas y JSON reales, fuentes diferenciadas |
| GitHub y despliegue | No autorizados; pendientes, sin URL pública |

## 10. Git y limitaciones
Se mantienen commits locales y no hay remoto. Consultar git log para el commit de esta etapa. No se modificaron identidades/configuraciones globales; la confianza Git se limita a este repositorio por comando.

No hay atomicidad distribuida ni FK entre proveedores. Existe ventana de concurrencia entre comprobar referencias y escribir. Acceso directo autorizado a Supabase puede eludir comprobaciones MongoDB del servicio. Listados/dashboard limitados a 1,000 registros por entidad. No se probó concurrencia intensiva, expiración prolongada de sesión ni hardware modesto. ESLint 9 emitió aviso de fin de soporte, aunque el lint ejecutado funciona.

## 11. Acciones humanas e inicio
- Para completar la rama pendiente: revisar/restablecer la contraseña de la segunda cuenta en Auth y corregir RLS_TEST_EMAIL/RLS_TEST_PASSWORD en .env.local; confirmar cuando esté listo. Ya se creó la cuenta, no hace falta crear otra ni autorizarla.
- Para confirmar las 46 comprobaciones de catálogo: ejecutar supabase/checks/001_verify_labtrace.sql actualizado en SQL Editor y comprobar total=46, correctas=46, todas_correctas=true.
- GitHub/Vercel necesitan autorización y autenticación posteriores; no se publicará ni contratará nada.
- SEED_EMAIL/SEED_PASSWORD pueden retirarse para uso normal, pues la app no las utiliza. Para completar la última prueba se necesitarán temporalmente otra vez si se retiran antes. Solo se requieren para seed, verificadores autenticados y test:live. Las variables RLS_TEST_* también son temporales; tras comprobar la rama denegada pueden retirarse y eliminarse la segunda cuenta de Auth. No eliminar la cuenta DEMO autorizada de uso normal.

Iniciar desde C:\dev\universidad\labtrace: npm run dev y abrir http://localhost:3000 con la cuenta DEMO. Para repetir nube: npm run build y npm run test:live, con las variables temporales configuradas y puertos 3102–3104 libres. No volver a ejecutar seed sobre cambios DEMO que se deseen conservar.

Se verificaron además dashboard (2 laboratorios/40 equipos/4 incidencias activas/2 resueltas) y el levantamiento de reporte desde el propio explorador mediante formulario. Evidencias: nube-dashboard.png y nube-reporte-incidencia.png. Los UUID/ObjectId se normalizan a minúsculas; las pruebas reales incluyeron referencia en mayúsculas y borrado protegido con UUID en mayúsculas, cerrando una posible divergencia entre UUID PostgreSQL y referencias string en MongoDB.
