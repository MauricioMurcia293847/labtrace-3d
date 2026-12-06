# Validación e informe consolidado
UNIA-001 — LabTrace 3D · 5 de diciembre de 2026 · America/Ojinaga. Versión objetivo 1.0.0. Responsable académico: Mauricio Antonio Murcia Aquino, UTCJ, ITDMN11.

## 1. Estado general
Implementación local conservada, corregida, instalada y compilada. Verificaciones locales completadas. **La entrega académica completa sigue pendiente de servicios reales y posterior despliegue.**

El sandbox sigue rechazando escrituras. La prueba puntual autorizada de creación, modificación y eliminación fue exitosa fuera de la ejecución restringida. La diferencia entre usuarios de ejecución también provocó el mensaje Git dubious ownership; se resolvió con safe.directory específico por comando y autorización, sin alterar ACL ni configuración global. npm pudo acceder al registro con autorización. No se desactivó el sandbox.

## 2. Funcionalidades implementadas
- Autenticación por correo/contraseña con Supabase Auth, cookies y lista de cuentas autorizadas.
- Páginas administrativas y API con verificación de sesión/autorización.
- CRUD de laboratorios, equipos, incidencias y soluciones; validaciones y mensajes en español.
- Diagnóstico, resolución, historial con responsable verificado, creación de solución desde incidencia resuelta.
- Expediente integrado, restricciones de eliminación y comprobación de referencias.
- Consulta agrupada de incidencias por UUID, cálculo de estados y error explícito cuando falta información.
- Dashboard por estados/categorías, actividad por actualización, búsquedas y filtros.
- Motor real Three/R3F/Drei: piso, paredes, mobiliario, estaciones, rótulos, raycasting, cámara, selección y alternativa convencional.
- SQL reproducible con FK/RLS, validadores/índices MongoDB, seed idempotente y script de comprobación real posterior.

Los flujos con bases reales están implementados en código pero no verificados todavía. No se usaron conexiones simuladas como evidencia de nube.

## 3. Arquitectura y versiones
Monolito modular Next.js con App Router y API Node.js. Presentación, motor, dominio, validación, servicios, datos y autenticación separados.

Node 24.12.0; npm 11.6.2; Git 2.52.0.windows.1.
Resolución instalada: Next 16.5.0; React 19.3.1; Fiber 9.8.2; Drei 10.7.9; Three 0.182.0; Supabase JS 2.120.0; SSR 0.12.7; MongoDB 7.10.0; Zod 4.6.7; TypeScript 5.9.3; Tailwind 4.3.5; Playwright 1.65.2. Resolución completa en package-lock.json. Instalación y compilación compatibles en el entorno probado.

## 4. Archivos principales
- src/app y src/app/api: navegación, módulos, expediente y endpoints.
- src/components: formularios, explorador y navegación.
- src/engine/scene.tsx: motor geométrico y controles.
- src/services/records.ts: operaciones, referencias y consultas integradas.
- src/data, src/auth, src/proxy.ts: conexiones, autorización y renovación de sesión.
- src/domain y src/validation: reglas, normalización y esquemas.
- supabase/migrations/001_labtrace.sql.
- scripts/mongo-init.mjs, mongo-schema.mjs, seed.mjs, verify-cloud.mjs y audit-secrets.mjs.
- tests/*.test.mjs, tests/browser, tests/scene-app y playwright.config.ts.
- README, docs/ARQUITECTURA.md y docs/BASES_DE_DATOS.md.

## 5. Resultados verificables
| Comprobación ejecutada | Resultado |
|---|---|
| Prueba autorizada de archivo temporal | Creación, modificación y eliminación: OK |
| npm install con red autorizada | Instalación completada y lock generado |
| Auditoría npm durante instalación | 0 vulnerabilidades notificadas en ese momento |
| npm ci --offline --cache .npm-cache --no-audit | Instalación reproducida desde lock, exit 0 |
| npm test | 31 pruebas, 31 pasan |
| npm run typecheck | exit 0 |
| npm run lint | exit 0, sin errores ni advertencias en la ejecución final |
| npm run build | exit 0, compilación y generación de rutas completadas |
| npm run test:browser | 12 pruebas, 12 pasan, Microsoft Edge headless |
| npm run audit:secrets | Sin patrones sensibles detectados en archivos actuales e historial revisado |
| Commit local inicial | 810b655, escritura Git verificada |
| db:mongo / seed / verify:cloud con nube | NO ejecutados: faltan proyectos y configuración |

Las 31 pruebas cubren precedencia, varias incidencias por equipo, transiciones, distribución espacial, restricciones, referencias, origen de solicitudes, normalización y validación Zod. Las reglas de restricciones están conectadas al servicio; estas pruebas siguen siendo unitarias, no prueban una eliminación real.

Las 12 pruebas de navegador cubren login en español, validación HTML, error de conexión, ausencia de administración sin servicios, tamaño móvil, API que falla cerrada, rechazo de origen ajeno, entradas inválidas, errores controlados, cabeceras, JSON roto, límite de cuerpo y motor 3D. La prueba 3D verifica WebGL, clic geométrico mediante proyección de cámara, selección por teclado, giro/zoom y reinicio. La prueba sin WebGL provoca deliberadamente el error del renderer y comprueba el mensaje alternativo.

Las pruebas HTTP sin servicios no prueban respuestas 401/403 con una sesión real ni RLS. Esas comprobaciones quedan pendientes.

### Evidencias locales reales
![Login local](evidencias/login-local.png)

Figura 1. Login real renderizado por la aplicación compilada, sin credenciales ni sesión.

![Motor 3D aislado](evidencias/motor-3d-local.png)

Figura 2. Motor original en una aplicación aislada de pruebas, dos estaciones sintéticas y selección verificada. No demuestra conexión o persistencia en nube. La interfaz de pruebas no es una ruta de producción.

Resultados detallados regenerables: test-results/browser-results.json y artefactos locales de Playwright, excluidos de Git.

## 6. Matriz académica
| Requisito | Implementación | Verificado / pendiente |
|---|---|---|
| GUI y código modular | Creado | Compilación, login y motor aislado verificados; módulos autenticados pendientes |
| Mínimo dos tablas y relación 1:N | SQL creado, tabla auxiliar de autorización | Ejecución PostgreSQL y RLS pendientes |
| Mínimo dos colecciones e índices | Scripts creados | Ejecución Atlas pendiente |
| CRUD cuatro entidades | API y formularios creados | Validación de entradas verificada; CRUD real pendiente |
| Persistencia en ambas nubes | Clientes preparados | Bloqueado por proyectos/configuración ausentes |
| Integración por UUID y estados | Servicio y dominio implementados | Funciones críticas verificadas; integración de nube pendiente |
| Seguridad | Sesiones, RLS, TLS, variables, origen y límites | Validación/origen/errores verificados; sesión real y políticas pendientes |
| Escena 3D interactiva | Implementada | Renderizado, selección y cámara verificados con fixtures |
| Evidencias de nube | No disponibles | Pendientes, no se inventaron capturas |
| Repositorio y despliegue | Git local con commit | GitHub/Vercel aplazados expresamente |

## 7. Supabase y Atlas
El responsable creó el proyecto independiente Supabase y configuró sus variables en .env.local; se verificó conectividad HTTP real. No se reutilizaron servicios, credenciales o recursos anteriores. Atlas sigue ausente. Las colecciones/tablas aún no se han confirmado en nube. El seed propone 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones; son objetivos de carga, no conteos observados.

La guía detallada está en BASES_DE_DATOS.md. verify:cloud está preparado para recuperar datos reales, revisar conteos, referencias y presencia de validadores sin modificar documentos.

## 8. GitHub y despliegue
Git local operativo; commit inicial 810b655. Los cambios posteriores de estabilidad/documentación se conservan en commits locales adicionales; consultar git log. Identidad técnica local LabTrace UNIA / labtrace@localhost especificada por comando, sin utilizar credenciales empresariales ni modificar identidades globales.

Por instrucción del responsable, no se configuró remoto ni se publicó en GitHub/Vercel. No hay URL de producción ni pruebas remotas. La cuenta académica y la autorización se proporcionarán después.

## 9. Correcciones cerradas y límites
Cerrados: cookies seguras también en login, helpers de restricciones integrados, preselección de solución por URL, eliminación de líneas vacías de listas, tipos/lint/compilación, actividad por actualización, afinidad por categoría/etiquetas, eliminación de probe.txt, errores de origen loopback, no-store en errores, lectura de cuerpos acotada y consulta directa por ID.

El problema de rótulos HTML de Drei en modo estricto se corrigió con sprites de textura generada por código. No se desactivó el modo estricto. Se añadió selección accesible por teclado y orientación inicial de cámara.

Pendientes/límites:
- CRUD real, RLS, sesiones y renovación, y recuperación después de recargar con nube.
- Pruebas de ambas fuentes reales indisponibles y operaciones concurrentes.
- Listados/dashboard de hasta 1,000 registros por entidad; sin paginación de servidor.
- No hay atomicidad entre PostgreSQL y MongoDB: existe una ventana entre comprobar referencias y escribir. Acceso directo autorizado a Supabase puede eludir comprobaciones del servicio.
- Rendimiento de un laboratorio completo y pruebas en equipos modestos.
- Etiquetas relacionadas se obtienen de soluciones vinculadas; no hay etiquetas propias en incidencias.
- ESLint 9 notificó fin de soporte durante instalación; sin vulnerabilidades notificadas por npm entonces. Las pruebas funcionan con la versión fijada.

## 10. Acciones humanas indispensables
1. Aplicar la migración en el Supabase nuevo ya creado y preparar Atlas nuevo gratuito siguiendo BASES_DE_DATOS.md. Si falta capacidad gratuita, detener esa creación sin contratar ni modificar otros proyectos.
2. Crear/autorizar la cuenta de demostración e introducir las variables en .env.local directamente. No enviar credenciales por chat.
3. Cuando se autorice una etapa de publicación: indicar cuenta académica GitHub y autenticar Vercel. Por ahora esa etapa está aplazada.
4. Autorizar separadamente una excepción de red amplia Atlas SOLO si se demuestra necesaria; no se ha aplicado ninguna.

Los scripts, pruebas y operaciones restantes pueden retomarse autónomamente cuando exista la configuración. No hace falta que el responsable ejecute manualmente comandos que las herramientas puedan ejecutar.

## 11. Inicio y siguiente validación
Desde el proyecto: npm ci, configurar .env.local, aplicar SQL y validadores, cargar DEMO, ejecutar verify:cloud y npm run dev. Para evaluar el estado local: npm test, npm run typecheck, npm run lint, npm run build y npm run test:browser.

Después de configurar nube: probar crear/consultar/editar/eliminar cada entidad; referencias inválidas; laboratorios con equipos; equipos con incidencias; incidencias con soluciones; dos incidencias activas en un equipo; resolver una y conservar rojo; mantenimiento administrativo tras resolver; salir de sesión y rechazar escritura; cuenta no autorizada; recargar y confirmar recuperación; desconectar cada fuente y comprobar error sin verde falso. Guardar evidencia real de cada operación antes de declarar cumplimiento completo.

## Actualización: Supabase conectado, migración pendiente
Se creó LabTrace por el responsable (Free/Healthy/us-east-1 declarados por él). Verificado desde este entorno:
- .env.local presente; variables Supabase coinciden en nombre con .env.example, no vacías y con formato HTTPS/clave publicable. No se mostraron valores.
- Exclusión de Git confirmada y archivo no versionado. Las variables Atlas/DEMO faltan, de acuerdo con la etapa actual.
- Auth health HTTP 200; settings HTTP 200, Email habilitado y registro público aún permitido.
- Tablas en consulta anónima: HTTP 404/PGRST205. No visibles en la API para ese rol; no permite afirmar por sí solo si existen.
- Evidencia saneada: [supabase-conectividad.json](evidencias/supabase-conectividad.json).

001_labtrace.sql revisada y reforzada: USAGE explícito del esquema para authenticated, revocación de privilegios heredados de PUBLIC/anon/authenticated sobre las tablas, CRUD mínimo, tabla de autorización cerrada, ejecución de RPC acotada, función de trigger no expuesta y notificación de recarga PostgREST. Se preservan RLS, restricciones, índices y políticas.

Preparados supabase/checks/001_verify_labtrace.sql (catálogos/permisos) y 002_authorize_demo.sql (alta autorizada con UUID y correo confirmado). NO aplicados remotamente. SQL Editor es la intervención necesaria, usando la sesión administrativa del panel sin incorporar secretos privilegiados a la aplicación.

Se añadieron check:supabase y verify:supabase. El primero se ejecutó realmente; el segundo espera la cuenta DEMO. No se ha probado login autenticado ni CRUD/persistencia todavía.

Regresión ejecutada tras los cambios: 31 pruebas unitarias, 12 de navegador, lint, tipos y compilación pasan. El navegador usa una compilación independiente .next-browser-tests con variables vacías desde build, por lo que no utiliza el Supabase real ni sustituye la compilación normal. Esto evita que los valores NEXT_PUBLIC integrados al compilar alteren las pruebas sin servicios.

Acciones humanas vigentes: aplicar SQL definitivo y comprobación, desactivar registro público, crear/confirmar y autorizar la cuenta DEMO, introducir sus credenciales temporalmente en .env.local. Instrucciones y rutas exactas en BASES_DE_DATOS.md, sección «Estado verificado de Supabase y aplicación por SQL Editor». MongoDB Atlas, GitHub y Vercel continúan pendientes.
