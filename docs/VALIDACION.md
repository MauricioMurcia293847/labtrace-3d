# Validación e informe consolidado
UNIA-001 — LabTrace 3D · Versión 1.0.0 aprobada · Estado vigente: GitHub y Vercel publicados. Las fechas de cada evidencia se conservan en sus archivos.
Responsable académico: MauricioMurcia293847 · UTCJ · ITDMN11 · Base de Datos en la Nube.

## 1. Estado general
**Aplicación publicada en [Vercel](https://labtrace-3d.vercel.app), con código en [GitHub](https://github.com/MauricioMurcia293847/labtrace-3d), rama main.** El responsable confirmó despliegue Hobby/Next.js, cuatro variables solo en Production, primer build de 42 segundos y autenticación Supabase operativa. La disponibilidad y protección sin sesión se comprobaron de forma independiente; el responsable ejecutó después la lectura autenticada productiva y se revisó su JSON real, con ocho comprobaciones aprobadas y conteos 2/40/7/3. Los datos son demostrativos persistidos en servicios reales, no datos operativos reales de UTCJ.

Se conservaron arquitectura, diseño, RLS, TLS, SCRAM y privilegios limitados. El responsable habilitó una excepción temporal de red Atlas 0.0.0.0/0 por una semana durante la evaluación; no se modificó o extendió en esta actualización. Vence de forma estimada el 13 de diciembre de 2026, America/Ciudad_Juarez (UTC−7); hora exacta no verificada. No es una configuración permanente ni una restricción de IP de origen.

## 2. Conexiones y persistencia: resultados históricos iniciales
| Fuente | Verificación ejecutada | Conteo del ensayo inicial |
|---|---|---:|
| Supabase / laboratorios | Sesión real, lectura y CRUD | 2 |
| Supabase / equipos | Sesión real, lectura y CRUD | 40 |
| Supabase / cuentas_autorizadas | RPC devuelve true; acceso directo protegido | Sin enumeración de usuarios |
| Atlas / incidencias | TLS, autenticación, validación e índices; CRUD | 6 |
| Atlas / soluciones | TLS, autenticación, validación e índices; CRUD | 3 |

Estos conteos corresponden al ensayo inicial, no al estado actual de producción. La captura local posterior registró 2/40/7/3 y la comprobación autenticada de producción registró también 2/40/7/3, sin modificar registros. Los conteos del ensayo se recuperaron con clientes nuevos después de limpiar los registros temporales. Cero equipos huérfanos en incidencias y cero soluciones con origen inexistente. Hay 4 índices por colección, incluido _id. Ambas colecciones tienen validación strict/error y rechazaron documentos inválidos con código 121.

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

**Verificado tras corregir las credenciales:** la segunda cuenta confirmó una sesión real y es_autorizado=false. SELECT en laboratorios/equipos devolvió cero filas; INSERT fue rechazado con 42501; UPDATE y DELETE sobre un registro de control no tuvieron efecto. La cuenta autorizada comprobó que el registro seguía intacto. La API rechazó el login con 403 y la lectura posterior con 401. El intento previo invalid_credentials queda como antecedente resuelto. No se ha probado una renovación de cookie tras vencimiento prolongado.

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
| npm run test:live | 4 escenarios verificados en ejecuciones separadas: 3 en la etapa anterior y el cuarto repetido ahora con éxito |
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

## 9. Matriz de cumplimiento académico consolidada

La matriz resume los criterios registrados en el proyecto; no atribuye una calificación ni sustituye la rúbrica original de la profesora. Se separan ensayos anteriores, confirmaciones del responsable y comprobaciones de producción realizadas ahora.

| Criterio | Estado | Evidencia y alcance |
|---|---|---|
| Aplicación gráfica y organización modular | Cumplido | Código propio, build aprobado, 63 unitarias y 15 escenarios de navegador en ejecuciones separadas |
| Dos tablas SQL, relación y restricciones | Cumplido | SQL versionado, CRUD/FK/unicidad ensayados; 46/46/todas_correctas=true confirmado por el responsable, sin simular exportación administrativa nueva |
| Dos colecciones documentales | Cumplido | Incidencias/soluciones, validadores strict/error e índices; seguridad-nube.json y ensayos de CRUD reales |
| Persistencia en ambas nubes | Verificada localmente y por lectura autenticada productiva | persistencia-nube.json, mejora-interfaz.json y produccion-autenticada.json; producción registró 2 laboratorios, 40 equipos, 7 incidencias y 3 soluciones, sin nuevas escrituras |
| Integración SQL–MongoDB | Cumplido en ensayos aprobados | UUID canónico, expediente, cálculo de estados y cuatro escenarios de integración real; no se repite escritura contra producción |
| Autenticación, autorización y RLS | Cumplido en ensayos y acceso productivo verificado | Login y API autenticadas aprobados en producción; páginas anónimas 307 y API 401 verificadas; denegación RLS previa documentada, sin repetir escrituras |
| Explorador WebGL, selección y cámara | Cumplido | Cámara/alternativa accesible aprobadas en ensayos; WebGL, explorador y selección aprobados además en la comprobación autenticada productiva |
| Gestión de incidencias y conocimiento | Cumplido | CRUD/restricciones probados, línea temporal, pasos numerados y capturas; registros actuales conservados |
| GitHub público e historial | Cumplido | Repositorio oficial, main, README, configuración, comentarios y evidencias; secretos y exclusiones revisados |
| Despliegue Vercel | Publicado y comprobado con y sin sesión | Login público 200, páginas 307, API anónimas 401 y ocho verificaciones autenticadas aprobadas; el estado automático del commit final se consulta tras el push |
| Seguridad de red en producción | Excepción temporal documentada | 0.0.0.0/0 una semana; vencimiento estimado 13/12/2026 UTC−7, hora no verificada; cierre o conectividad acotada tras evaluación |
| Documento técnico final | Materiales consolidados | Arquitectura/modelos, código/SQL, pruebas, matriz, capturas y URLs disponibles; redacción y entrega del documento universitario final pendientes |
## 10. Git y limitaciones
Se conserva el historial completo en main y origin apunta al repositorio académico oficial. La URL productiva está configurada en Website de GitHub. Los cambios documentales se publican mediante push normal, sin force push ni cambios globales; el estado del contexto Vercel del commit se consulta después del push.

No hay atomicidad distribuida ni FK entre proveedores. Existe ventana de concurrencia entre comprobar referencias y escribir. Acceso directo autorizado a Supabase puede eludir comprobaciones MongoDB del servicio. Listados/dashboard limitados a 1,000 registros por entidad. No se probó concurrencia intensiva, expiración prolongada de sesión ni hardware modesto. ESLint 9 emitió aviso de fin de soporte, aunque el lint ejecutado funciona.

## 11. Cierre técnico de producción y limitación operativa

Las cuentas/variables temporales ya fueron retiradas y las credenciales rotadas, según confirmación del responsable. Las 46 comprobaciones SQL están confirmadas. No se repiten esas operaciones ni seed.

La verificación pública quedó guardada en [produccion-publica.json](evidencias/produccion-publica.json): login 200; dashboard, explorador, incidencias y soluciones redirigen a login (307); las cuatro API de datos rechazan acceso sin sesión (401).

La comprobación autenticada fue ejecutada exitosamente por el responsable el **2026-12-07T01:00:37.150Z** y revisada en este cierre. Evidencia: [produccion-autenticada.json](evidencias/produccion-autenticada.json), origen Vercel productivo con autenticación humana y recorrido de solo lectura.

| Comprobación productiva | Resultado registrado |
|---|---|
| Login | Aprobado |
| API autenticadas | Aprobadas |
| Dashboard | Aprobado |
| Contexto WebGL | Aprobado |
| Explorador 3D | Aprobado |
| Selección de equipo | Aprobada |
| Incidencias | Consulta aprobada |
| Soluciones | Consulta aprobada |

Los conteos del recorrido son **2 laboratorios, 40 equipos, 7 incidencias y 3 soluciones**. El JSON informa verificacion_completada=true y nuevas_capturas=false. Se comprobó su estructura, los indicadores y la ausencia de patrones o coincidencias con valores privados locales antes de publicarlo. No contiene contraseñas, tokens, cookies, perfiles de sesión ni datos identificadores de los registros.

El resultado acredita lecturas y visualización autenticadas desde producción; no se presenta como una nueva ejecución de CRUD, RLS negativo o pruebas de escritura. Esas funcionalidades conservan sus ensayos reales aprobados previamente. No se repitieron pruebas innecesarias, no se modificaron funcionalidades o bases y las capturas existentes conservan su procedencia local.

La identidad de autor se configura exclusivamente en .git/config de este repositorio con Mauricio Antonio Murcia Aquino y el noreply asociado al ID/usuario autenticados de GitHub, verificados antes de usarlo. No se alteran configuraciones globales, firmas ni commits anteriores; la atribución del nuevo commit se comprueba tras publicarlo.

No quedan comprobaciones técnicas pendientes para este cierre. Permanece el límite operativo de Atlas: vencimiento estimado el **13/12/2026, America/Ciudad_Juarez (UTC−7)**, sin hora exacta verificada. No se amplía ni hace permanente la regla; la continuidad después de la evaluación requiere retirarla o una conectividad acotada autorizada. No se contrata ningún servicio. La redacción y entrega del documento técnico universitario final continúa con los materiales consolidados abajo.

Para repetir la comprobación solo si se necesita posteriormente: `node scripts/capture-demo.mjs --production-check`, con login únicamente en la ventana de la URL oficial; no es una tarea pendiente ni una instrucción de volver a ejecutar este cierre.
El siguiente párrafo conserva una evidencia histórica de la integración previa:
Se verificaron además dashboard (2 laboratorios/40 equipos/4 incidencias activas/2 resueltas) y el levantamiento de reporte desde el propio explorador mediante formulario. Evidencias: nube-dashboard.png y nube-reporte-incidencia.png. Los UUID/ObjectId se normalizan a minúsculas; las pruebas reales incluyeron referencia en mayúsculas y borrado protegido con UUID en mayúsculas, cerrando una posible divergencia entre UUID PostgreSQL y referencias string en MongoDB.

## Cierre de la cuarta prueba de integración
Se repitió SOLO:
```powershell
npm.cmd run test:live -- --grep "RLS con cuenta autenticada"
```

Resultado real: **1 prueba ejecutada, 1 pasada**, sin omitidos, en 10.1 s (escenario 4.1 s). Se usaron las variables corregidas directamente desde .env.local y no se mostraron sus valores. Los otros tres escenarios de nube ya estaban verificados en la etapa anterior; no se repitieron, ni tampoco unitarias, compilación o navegador aislado en esta sesión de cierre.

La evidencia rls-no-autorizado.json confirma sesión válida sin autorización, RPC false, lecturas filtradas, inserción rechazada, actualización/eliminación sin efecto y API denegada. El finally de la prueba verificó además que sus dos posibles identificadores temporales no permanecieran en laboratorios.

La integración real quedó cerrada en sus cuatro escenarios funcionales y de seguridad. En aquella etapa estaban pendientes la confirmación estructural y la publicación; posteriormente el responsable confirmó 46/46/true, retiro de temporales, rotación y despliegue. No se repiten esas operaciones por este cierre documental.

La segunda cuenta y las cuatro variables temporales ya fueron retiradas, conservando la cuenta DEMO autorizada y las variables normales. El detalle de rotación y del resumen SQL está al final de BASES_DE_DATOS.md.

## Última iteración: interfaz, motor 3D y documentación interna (2026-12-06)

La conectividad quedó restablecida antes del refinamiento. El responsable confirmó login DEMO, navegación, explorador real, creación y persistencia de una incidencia, y 40 equipos visibles en Supabase. El resumen local previo confirma rotación DEMO y autorización conservada. La comprobación de solo lectura de esta iteración verificó Supabase Auth HTTPS y Atlas con TLS 1.3, autenticación, ping y conteos de 7 incidencias/3 soluciones. Evidencia: [conexiones-seguridad.json](evidencias/conexiones-seguridad.json). No se ejecutaron seed, migraciones, cambios de contraseña ni CRUD contra los servicios reales.

Se unificaron tipografía, espaciado, contraste, iconos SVG y componentes de estado. El dashboard calcula indicadores, distribución de equipos, categorías, prioridades activas y actividad reciente exclusivamente desde las lecturas autorizadas. Los formularios conservan las operaciones existentes con nombres claros, dos columnas cuando hay espacio, mensajes y diálogo nativo con foco confinado, Escape y retorno de foco. Incidencias muestran prioridad/estado y diagnóstico/resolución; conocimiento presenta etiquetas, síntomas y pasos numerados. El expediente incorpora línea temporal. El login sigue aceptando contraseñas existentes no vacías y delega su comprobación a Supabase, sin política local de longitud.

El motor conserva React Three Fiber y la generación desde coordenadas/rotación SQL. Incluye monitores, bases, teclado, ratón, gabinete, mesas y sillas con geometrías sencillas; aula abierta con ventanas, puerta, pizarrón y detalle vegetal cuando hay espacio. Materiales mates, sombras de una luz direccional, DPR limitado a 1.5 y renderizado bajo demanda evitan renderizar continuamente una escena inmóvil. Etiquetas bajo demanda, anillo de selección y transición discreta mejoran legibilidad. La cámara se adapta al aula; hay zoom, giro, desplazamiento con ratón o teclado y restablecimiento sin recargar geometrías. La lista conserva consulta y selección sin WebGL. No se certificaron FPS ni rendimiento en hardware modesto.

La revisión interna abarcó páginas/componentes, endpoints, autenticación/autorización, cookies, conexiones, validación y normalización UUID, servicios CRUD, restricciones entre proveedores, cálculo visual, geometría/cámara, scripts de configuración y verificación, validadores/índices MongoDB, SQL/RLS y pruebas. Se agregaron comentarios concretos en español y formato legible al código propio; no se editaron bibliotecas ni archivos generados. Las modificaciones SQL son comentarios y no se aplicaron al proyecto remoto.

| Comprobación relevante | Resultado |
|---|---|
| Pruebas unitarias | 63/63 pasan; cubren estados, referencias, normalización, validación y seguridad de scripts |
| ESLint | Pasa sin errores ni advertencias al cierre |
| TypeScript | Pasa |
| Compilación de producción | Pasa con la configuración local real |
| Navegador: acceso, móvil, errores y seguridad | 10 escenarios de smoke pasan con servicios desactivados |
| WebGL, selección y cámara | 2 escenarios pasan: contexto/render, clic geométrico, selector, giro/zoom, botón de acercar, desplazamiento por teclado, reset y alternativa sin WebGL |
| Componentes de gestión | 3 escenarios pasan: prioridad/filtro/edición, procedimientos multilínea normalizados, diálogo modal/Escape/retorno de foco; solicitudes interceptadas sin persistencia |

Los 15 escenarios de navegador se verificaron en ejecuciones separadas. La primera pasada tuvo 11/12 correctos: un estilo antiguo del fixture cubría el botón de zoom; se retiró ese estilo. Los nuevos ensayos de formularios requirieron usar nombres accesibles de textbox/combobox. La repetición específica final pasó 5/5. Reportes locales en test-results/browser-results.json y scene-results.json, excluidos de Git; el primero conserva el fallo inicial y el segundo la ejecución específica final exitosa. No se repitió la suite CRUD/RLS de nube para obtener capturas ni se crearon registros temporales en las bases.

La captura autenticada terminó correctamente el 2026-12-06T23:48:08.662Z. Se revisaron las seis imágenes de login, dashboard, explorador, equipo seleccionado, incidencias y base de conocimiento. El [resumen real](evidencias/mejora-interfaz.json) acredita el recorrido de solo lectura con 2 laboratorios, 40 equipos, 7 incidencias y 3 soluciones. Los registros son demostrativos, no información operativa real de una institución. No se incluyen contraseñas, tokens, cookies, perfiles de sesión ni datos personales de alumnos o personal.

Evidencias actuales: [login](evidencias/mejora-login.png), [dashboard](evidencias/mejora-dashboard.png), [explorador](evidencias/mejora-explorador-3d.png), [equipo seleccionado](evidencias/mejora-equipo-seleccionado.png), [incidencias](evidencias/mejora-incidencias.png) y [conocimiento](evidencias/mejora-conocimiento.png). Las capturas anteriores y el [fixture local del motor](evidencias/mejora-motor-fixture-local.png) se conservan con su procedencia histórica; no se presentan como lecturas actuales ni como datos institucionales reales. Los identificadores de los ensayos históricos pertenecen a cuentas/registros de demostración y no son credenciales de acceso.
El repositorio académico está publicado en main y conserva el historial; Vercel Hobby sirve la versión 1.0.0 en la URL oficial. Las capturas anteriores siguen acreditando la interfaz local con servicios reales. El estado público actual y la excepción temporal de red se describen en las secciones 1, 9 y 11.

La preparación pública incorpora las seis capturas revisadas y su resumen de procedencia. El README distingue servicios reales de datos demostrativos, actualiza los resultados aprobados y documenta instalación/configuración sin credenciales. La revisión de archivos e historial no encontró patrones sensibles ni coincidencias con los valores privados locales. Se revisaron también metadatos PNG y exclusiones; .env.local, dependencias, cachés, resultados, sesiones locales y configuración de Vercel no forman parte del contenido publicable. Los next-env.d.ts generados se retiraron del índice sin borrarlos del equipo y quedan ignorados; sus versiones históricas no contienen secretos y se conservan los commits originales.

No se repitieron pruebas funcionales ni se modificaron datos, credenciales o lógica de la aplicación en la preparación de publicación. Se comprobaron enlaces relativos del README, archivos necesarios para construir y las reglas de exclusión. El responsable completó posteriormente el despliegue Vercel; el cierre actual incluye además la revisión del recorrido autenticado realmente ejecutado por el responsable y el estado del despliegue automático.

## Materiales para el documento técnico universitario final

| Apartado de entrega | Material existente |
|---|---|
| Contexto, objetivo y alcance | README, versión 1.0.0 y límites de este informe; no presentar datos DEMO como datos institucionales |
| Arquitectura e infraestructura | ARQUITECTURA.md y diagrama Vercel–Supabase–Atlas actualizado |
| Modelo relacional | BASES_DE_DATOS.md, supabase/migrations/001_labtrace.sql y comprobación de catálogo 46/46 comunicada por el responsable |
| Modelo documental | scripts/mongo-schema.mjs, validadores/índices y seguridad-nube.json |
| Integración y seguridad | Servicios y módulos comentados, normalización UUID, flujo Auth/RLS, rls-no-autorizado.json y excepción de red con caducidad estimada |
| Interfaz y demostración | Seis capturas mejora-*.png y mejora-interfaz.json; procedencia local explícita y registros demostrativos |
| Pruebas y resultados | Matriz de esta sección, evidencias históricas, produccion-publica.json y produccion-autenticada.json revisado; ocho verificaciones productivas reales y conteos 2/40/7/3 |
| Reproducibilidad y publicación | README, package-lock.json, configuración, repositorio oficial y URL de producción |
| Conclusiones y limitaciones | Sin transacción distribuida, límite de 1,000 registros, sin benchmark y continuidad condicionada al cierre de la excepción Atlas |

No se crea otro informe paralelo ni se repiten las pruebas aprobadas para redactar estos materiales. En este cierre se revisan la evidencia autenticada, secretos, enlaces, identidad Git local y estado del despliegue automático del commit final; no se modifica ni vuelve a probar la aplicación.
