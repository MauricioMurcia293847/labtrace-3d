# Arquitectura
## Propósito y límites
LabTrace 3D administra activos tecnológicos e incidencias académicas y conserva conocimiento. La escena representa registros administrativos, sin telemetría.

## Infraestructura desplegada

Repositorio oficial: https://github.com/MauricioMurcia293847/labtrace-3d. Aplicación: https://labtrace-3d.vercel.app. Next.js y las rutas API Node.js se alojan en Vercel Hobby, entorno Production, desde main. El navegador recibe la interfaz y ejecuta WebGL; las verificaciones de sesión, autorización y acceso a Atlas permanecen del lado servidor. Supabase aloja Auth/PostgreSQL y Atlas conserva las colecciones, fuera de Vercel.

Las cuatro variables normales están disponibles exclusivamente en Production. Las variables NEXT_PUBLIC_* forman parte del cliente durante el build; MONGODB_* permanece en el servidor. Los entornos Preview/Development no se configuran implícitamente. La integración GitHub/Vercel comunica el resultado de los despliegues mediante el contexto de estado Vercel del commit.

Atlas permite temporalmente 0.0.0.0/0 para esta evaluación: alta declarada el 6 de diciembre de 2026, duración una semana, vencimiento estimado el 13 de diciembre de 2026 en America/Ciudad_Juarez (UTC−7), sin hora exacta verificada. TLS/SCRAM y privilegios limitados siguen vigentes, pero la entrada no restringe IP de origen. El detalle y el cierre de esta excepción están en BASES_DE_DATOS.md; no es un patrón de seguridad permanente ni se modificó durante esta actualización.

## Distribución modular
- src/app: páginas App Router y API REST; el grupo (private) verifica sesión y autorización.
- src/components: navegación, autenticación, formularios, tarjetas y explorador.
- src/engine: geometrías reutilizables, Canvas WebGL, cámara y selección.
- src/domain: cálculo de estados, integración agrupada y distribución espacial.
- src/validation: Zod para datos de entrada.
- src/services: operaciones de negocio y traducción segura de errores HTTP.
- src/data: clientes centralizados Supabase y MongoDB.
- src/auth: verificación remota de usuario y lista de cuentas autorizadas.
- supabase/migrations y scripts: inicialización y datos demostrativos.
- tests: pruebas unitarias con node:test y escenarios de navegador aislados o con servicios reales.

```mermaid
flowchart LR
    G[GitHub: main] -->|build y despliegue| N
    U[Navegador: interfaz y WebGL] -->|HTTPS| N
    subgraph V[Vercel Hobby: Production]
        N[Next.js App Router y API Node.js]
        I[Integración por UUID]
    end
    N --> A[Supabase Auth: verificar usuario]
    N --> P[(Supabase PostgreSQL: RLS y autorización)]
    N -->|TLS y SCRAM| M[(MongoDB Atlas: incidencias y soluciones)]
    P --> I
    M --> I
    I --> U
```

## Flujo del explorador
GET /api/explorador/:id obtiene laboratorio y equipos desde PostgreSQL. Una consulta MongoDB con equipo_id $in recupera las incidencias del conjunto completo. integrate agrupa por UUID y calcula estados. No se realiza una consulta por equipo. Si una fuente falla, la API devuelve error y el cliente elimina el modelo disponible para no presentar verde por falta de información.

Precedencia con ambas fuentes disponibles: fuera de servicio → incidencia activa → mantenimiento → operativo. Si falta una fuente, desconocido/error explícito. Resolver una incidencia conserva el rojo si quedan otras activas.

La escena se carga con dynamic y ssr:false. Emplea modelos geométricos de escritorio, monitor, teclado, torre y silla; piso y dos paredes. OrbitControls implementa giro, zoom y desplazamiento. Hay etiquetas, selección, panel contextual, reinicio de cámara y listado alternativo. Renderizado WebGL, clic geométrico, selección por teclado, controles de cámara y alternativa sin WebGL se verificaron en Edge headless con una aplicación de pruebas aislada y datos sintéticos. El explorador con bases reales se verificó con 20 estaciones DEMO y fuentes integradas.

## API
- GET/POST /api/{laboratorios|equipos|incidencias|soluciones}
- GET/PUT/DELETE /api/{entidad}/:id
- GET /api/explorador/:laboratorioUUID
- GET /api/expediente/:equipoUUID
- POST /api/auth: correo y contraseña
- DELETE /api/auth: cerrar sesión

PUT recibe la representación editable completa; no acepta operadores MongoDB arbitrarios. Formularios visibles en español. Validaciones estrictas, cuerpo máximo de 64 KiB y comprobación estricta de Origin frente al Host y protocolo en mutaciones. Se evita comparar con el host normalizado de NextURL para conservar el funcionamiento en loopback. La lectura de cuerpos se limita durante el streaming, antes del parseo JSON. Autenticación verificada con getUser, después autorización con es_autorizado. Sin autorización pública de escritura.

## Decisiones
Se usa @supabase/ssr para transportar la sesión mediante cookies y @supabase/supabase-js en seed. No se utiliza clave privilegiada de Supabase. El cliente MongoDB conserva un pool de hasta 5 conexiones por instancia y restablece la promesa tras errores. El nombre de base está fijado a labtrace y se exige SRV/TLS.

Proxy renueva sesión y establece cookies HttpOnly, SameSite=Lax y Secure en producción. El cliente de rutas aplica también estas opciones explícitas, incluido el login. La API y páginas vuelven a verificar autorización independientemente del proxy.

No se añadieron bibliotecas de UI, estado global, ORM, microservicios ni P2. Las pruebas unitarias usan node:test. Se añadió Playwright únicamente como dependencia de desarrollo para pruebas automatizadas de navegador. Instalación, tipos, lint y compilación están verificados; la resolución completa se conserva en package-lock.json.

## Referencias consultadas
- [Next.js: instalación y requisitos](https://nextjs.org/docs/app/getting-started/installation).
- [React Three Fiber: relación entre versiones React y Fiber](https://r3f.docs.pmnd.rs/getting-started/installation).
- [Supabase: cliente SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client).
- [Next.js en npm](https://www.npmjs.com/package/next?activeTab=versions).
- [Driver MongoDB en npm](https://www.npmjs.com/package/mongodb).

Las referencias fundamentan el diseño; no son evidencia de compilación o conectividad de esta aplicación.

## Estabilidad del motor y pruebas aisladas
Los rótulos son sprites con CanvasTexture generada por código, sin fuentes descargadas ni raíces HTML adicionales. Esto corrigió la desaparición de etiquetas observada con Html de Drei durante el montaje en modo estricto. No se deshabilitó ese modo. Las texturas se liberan al desmontar.

tests/scene-app importa el mismo motor y lo prueba sin autenticación ni bases; solo existe bajo el directorio de pruebas y se inicia en otro puerto. No se añadió una ruta sin autenticación a producción. Las pruebas de selección esperan fotogramas reales antes de hacer clic y antes de capturar evidencia tras reiniciar cámara.

Las pruebas de la app principal arrancan producción con configuración de servicios vacía para verificar que falle cerrada. Esas pruebas aisladas no prueban sesión válida ni persistencia. La aceptación real ahora se ejecuta por separado con playwright.live.config.ts.
Las pruebas HTTP sin servicios usan scripts/browser-server.mjs: compila en .next-browser-tests con variables explícitamente vacías antes de iniciar el servidor. La compilación normal .next conserva la configuración real. check-supabase.mjs consulta solo el proyecto indicado en .env.local y registra metadatos sin credenciales; verify-supabase.mjs comprobó la sesión DEMO autorizada y lecturas reales.

## Validación con servicios reales y producción
La aplicación local ya se ejecutó contra Supabase y Atlas reales, con datos sintéticos persistidos. La publicación Vercel y el login Supabase en producción fueron confirmados por el responsable; la comprobación pública actual verificó login 200, páginas privadas redirigidas y API 401 sin sesión. La comprobación autenticada de lectura en producción se prepara por separado, sin repetir CRUD ni presentar capturas locales como capturas de producción. CRUD, expediente, estados visuales, recarga, generación de solución y restricciones se verificaron en tests/live/cloud.spec.ts. La escena importada por la aplicación no usa fixtures ni APIs simuladas en ese modo.

playwright.live.config.ts usa tres procesos locales: normal (3102), URI MongoDB inalcanzable solo para ese proceso (3103) y transporte Supabase fallido mediante scripts/fault-supabase.mjs (3104). Los dos últimos son fallos controlados de pruebas; no modifican proveedores, IP, TLS ni RLS. Traces/videos/storageState se omiten para no guardar credenciales. Las capturas solo se toman en pantallas autenticadas sin campos de contraseña.

La sesión distingue falta de autenticación (401), falta de autorización (403) y fallos del servicio (503). Los errores de transporte de Auth no se presentan como contraseña incorrecta. La prueba de segunda cuenta authenticated sin autorización pasó con sesión real, lecturas filtradas, escrituras bloqueadas y rechazo de la API; las variables usadas son temporales.

La inicialización MongoDB compara validadores y omite collMod si coinciden. Un cambio que requiera permisos administrativos puede usar MONGODB_INIT_URI separada, exclusiva del script; el cliente de la app no la lee. La creación y repetición actuales funcionaron con readWrite de labtrace.

El catálogo SQL se amplió con conteos de las 46 comprobaciones. La autorización manual cambió a un único valor null editable, evitando el reemplazo global del UUID provisional que causó P0001.

Se normalizan UUID/ObjectId tanto al validar cuerpos como al validar rutas. PostgreSQL acepta UUID sin depender de mayúsculas, pero MongoDB conserva equipo_id como texto: usar una forma canónica evita incidencias invisibles y comprobaciones de borrado con diferencias de escritura.
