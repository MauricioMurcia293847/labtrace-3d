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

## 9. Matriz académica
| Criterio | Estado y evidencia |
|---|---|
| Aplicación gráfica y organización modular | Implementado y compilado; páginas privadas reales y 3D verificados |
| Dos tablas Supabase, estructura y relación | Datos/CRUD/FK/unicidad verificados; catálogo de 46 requiere confirmación global del responsable |
| Dos colecciones MongoDB | Creación, validación, índices, CRUD y recuperación reales verificados |
| Persistencia en ambas nubes | Verificada con datos DEMO y clientes nuevos |
| Integración en una aplicación | UUID, expediente, estados y ciclo completo verificados |
| Autenticación y seguridad | Autorizado, anon y authenticated sin autorización verificados; RLS y API rechazan acceso indebido |
| Buenas prácticas y pruebas | Tipos/lint/build/unitarias/navegador/locales y nube ejecutadas |
| Evidencias y fundamentos técnicos | Capturas y JSON reales, fuentes diferenciadas |
| GitHub y despliegue | No autorizados; pendientes, sin URL pública |

## 10. Git y limitaciones
Se mantienen commits locales y no hay remoto. Consultar git log para el commit de esta etapa. No se modificaron identidades/configuraciones globales; la confianza Git se limita a este repositorio por comando.

No hay atomicidad distribuida ni FK entre proveedores. Existe ventana de concurrencia entre comprobar referencias y escribir. Acceso directo autorizado a Supabase puede eludir comprobaciones MongoDB del servicio. Listados/dashboard limitados a 1,000 registros por entidad. No se probó concurrencia intensiva, expiración prolongada de sesión ni hardware modesto. ESLint 9 emitió aviso de fin de soporte, aunque el lint ejecutado funciona.

## 11. Acciones humanas e inicio
- La rama de segunda cuenta ya pasó. Puede eliminarse esa cuenta temporal de Auth y retirarse RLS_TEST_EMAIL/RLS_TEST_PASSWORD; conservar la cuenta DEMO autorizada.
- Para confirmar las 46 comprobaciones de catálogo: ejecutar supabase/checks/001_verify_labtrace.sql actualizado en SQL Editor y comprobar total=46, correctas=46, todas_correctas=true.
- GitHub/Vercel necesitan autorización y autenticación posteriores; no se publicará ni contratará nada.
- Ya pueden retirarse SEED_EMAIL/SEED_PASSWORD y RLS_TEST_*; la app normal no las utiliza. Solo se reintroducirán temporalmente si se repiten seed/verificadores/test:live.

Iniciar desde C:\dev\universidad\labtrace: npm run dev y abrir http://localhost:3000 con la cuenta DEMO. Para repetir nube: npm run build y npm run test:live, con las variables temporales configuradas y puertos 3102–3104 libres. No volver a ejecutar seed sobre cambios DEMO que se deseen conservar.

Se verificaron además dashboard (2 laboratorios/40 equipos/4 incidencias activas/2 resueltas) y el levantamiento de reporte desde el propio explorador mediante formulario. Evidencias: nube-dashboard.png y nube-reporte-incidencia.png. Los UUID/ObjectId se normalizan a minúsculas; las pruebas reales incluyeron referencia en mayúsculas y borrado protegido con UUID en mayúsculas, cerrando una posible divergencia entre UUID PostgreSQL y referencias string en MongoDB.

## Cierre de la cuarta prueba de integración
Se repitió SOLO:
```powershell
npm.cmd run test:live -- --grep "RLS con cuenta autenticada"
```

Resultado real: **1 prueba ejecutada, 1 pasada**, sin omitidos, en 10.1 s (escenario 4.1 s). Se usaron las variables corregidas directamente desde .env.local y no se mostraron sus valores. Los otros tres escenarios de nube ya estaban verificados en la etapa anterior; no se repitieron, ni tampoco unitarias, compilación o navegador aislado en esta sesión de cierre.

La evidencia rls-no-autorizado.json confirma sesión válida sin autorización, RPC false, lecturas filtradas, inserción rechazada, actualización/eliminación sin efecto y API denegada. El finally de la prueba verificó además que sus dos posibles identificadores temporales no permanecieran en laboratorios.

La integración real queda cerrada en sus cuatro escenarios funcionales y de seguridad. La confirmación administrativa del resumen estructural 46/46/true y la autorización de publicación/despliegue siguen pendientes. No se eliminaron cuentas ni se rotaron contraseñas durante esta sesión: se documentó el procedimiento para hacerlo antes de un despliegue autorizado.

La segunda cuenta puede eliminarse ahora; conservar la cuenta DEMO autorizada. Se pueden retirar SEED_EMAIL/SEED_PASSWORD y RLS_TEST_EMAIL/RLS_TEST_PASSWORD de .env.local. Las cuatro variables de conexión normales deben permanecer. El detalle de rotación y del resumen SQL está al final de BASES_DE_DATOS.md.

## Cierre de seguridad y corrección de login: estado vigente (2026-12-06)

Confirmado por el responsable: SQL 46/46/todas_correctas=true, eliminación de la cuenta RLS temporal y sus cuatro variables, rotación de labtrace_app/actualización de URI y autorización de la nueva IP. La rotación DEMO fue exitosa. El resumen local del 2026-12-06T22:01:18.171Z confirma nueva contraseña, UUID/autorización conservados, rechazo de la anterior, limpieza de sesiones y conteos Supabase 2 laboratorios/40 equipos. No se publican contraseñas ni tokens del resumen.

Se corrigió la inconsistencia del login: el frontend elimina minLength=8 y conserva input password obligatorio; el backend usa loginSchema con contraseña string no vacía, sin límite de creación de contraseña ni trim. Supabase Auth comprueba las credenciales existentes. Se conservan validación de correo/tipos/campos, límite global del cuerpo HTTP, comprobación de origen, cookies, autenticación, autorización mediante es_autorizado y RLS. No se cambiaron contraseñas, usuarios ni políticas de seguridad durante esta corrección.

| Verificación específica | Resultado |
|---|---|
| Validación login y errores Auth | 5/5 pruebas pasan: longitudes existentes incluida seis, preservación exacta de espacios, entradas inválidas y clasificación de errores |
| Diagnóstico de autenticación Atlas | 1 prueba específica pasa; distingue código 8000 de alerta TLS |
| Lint de archivos afectados | Pasa |
| Compilación actualizada | npm run build pasa, incluida comprobación TypeScript |
| Formulario real en Edge headless | Envía seis caracteres sintéticos sin alterarlos; respuesta UI simulada para evitar credenciales reales |
| Aplicación de demostración | localhost:3000/login responde 200 con el campo password actualizado, sin minlength; se conservó el proceso LabTrace existente |
| API real y Supabase | Una credencial sintética incorrecta de seis caracteres llega a Auth y devuelve 401; contraseña vacía devuelve 400; API privada anónima devuelve 401 |
| Supabase real | Auth HTTPS 200; login DEMO y conteos 2/40 respaldados por el resumen previo de rotación, sin repetir ese login |
| Atlas real | DNS/TCP y TLS 1.3 con certificados válidos en los tres nodos; código 8000 de autenticación rechazada, también con authSource=admin explícito; ping/conteos pendientes |

Evidencia: [login-validacion.json](evidencias/login-validacion.json) y [conexiones-seguridad.json](evidencias/conexiones-seguridad.json). La primera comprobación del navegador necesitó corregir selectores del propio ensayo para evitar codificación de terminal y el anuncio accesible adicional de Next.js; la ejecución final pasó. No hubo cambios de producto derivados de esos selectores.

No se repitieron la suite completa, CRUD, RLS ni pruebas 3D previamente aprobadas. Se compiló una vez porque cambiaron frontend/backend. La demostración integral sigue limitada por las credenciales de conexión Atlas: debe sincronizarse MONGODB_URI con la contraseña vigente de labtrace_app, sin volver a rotarla. No se deshabilitaron TLS, confirmaciones o RLS. Los conteos MongoDB históricos 6/3 no se presentan como lecturas actuales.

Los comandos de conexión, arranque y preparación de publicación permanecen en [BASES_DE_DATOS.md](BASES_DE_DATOS.md#demostración-y-preparación-de-publicación). No se creó remoto ni se publicaron recursos en GitHub/Vercel. No hubo cargos, cambios de ACL o configuraciones globales.
