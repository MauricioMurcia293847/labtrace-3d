# LabTrace 3D

**Visualiza. Identifica. Resuelve.**

**[Abrir aplicación en producción](https://labtrace-3d.vercel.app)** · [Repositorio oficial](https://github.com/MauricioMurcia293847/labtrace-3d)

Versión **1.0.0** · Proyecto académico **UNIA-001** · Base de Datos en la Nube.

Aplicación web para administrar laboratorios tecnológicos, consultar sus equipos en una escena tridimensional y dar seguimiento a incidencias y soluciones técnicas. La representación se genera desde los registros guardados; no es telemetría ni un gemelo digital completo.

![Explorador tridimensional con veinte estaciones demostrativas](docs/evidencias/mejora-explorador-3d.png)

## Datos demostrativos y evidencia real

Las capturas provienen de la aplicación local conectada a **servicios reales de Supabase y MongoDB Atlas**, con autenticación humana. Los registros son **demostrativos**: no representan inventario, usuarios, incidencias o información operativa real de una institución educativa.

La captura del 6 de diciembre de 2026 contiene **2 laboratorios, 40 equipos, 7 incidencias y 3 soluciones**. Estos conteos describen ese momento, no son valores fijos de la aplicación. El [resumen de captura](docs/evidencias/mejora-interfaz.json) registra la procedencia y los conteos; las evidencias anteriores conservan sus fechas y resultados históricos.

El repositorio no incluye contraseñas DEMO, claves administrativas ni acceso a las bases utilizadas para la demostración.

## Características

- Explorador WebGL con mobiliario, arquitectura abierta, selección de equipos, estados integrados y controles de cámara por ratón y teclado. Incluye listado accesible sin WebGL.
- Dashboard con indicadores, estados de equipos, categorías, prioridades y actividad calculados desde los datos autorizados.
- CRUD de laboratorios, equipos, incidencias y soluciones, con validación de referencias y protección de borrados relacionados.
- Expediente técnico con especificaciones, diagnóstico, resolución e historial; base de conocimiento con búsqueda, etiquetas y procedimientos numerados.
- Autenticación Supabase, autorización por cuenta, políticas RLS, TLS y manejo de errores controlados. El login acepta credenciales existentes y delega su comprobación a Auth.
- Interfaz oscura responsiva, navegación por teclado y comentarios técnicos en español en el código propio.

## Arquitectura y tecnologías

Monolito modular con **Next.js App Router y API Node.js**, alojado en **Vercel Hobby** desde la rama **main**. Los servicios verifican la sesión antes de consultar o modificar datos. Las cuatro variables normales están configuradas exclusivamente en **Production**; Preview y Development no disponen de esa configuración.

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

| Área | Tecnologías |
|---|---|
| Aplicación | Next.js 16.5, React 19.3, TypeScript 5.9 |
| Interfaz y 3D | Tailwind CSS 4.3, Three.js 0.182, React Three Fiber 9.8, Drei 10.7 |
| Datos y seguridad | Supabase Auth/PostgreSQL, MongoDB Atlas y driver 7.10, Zod 4.6 |
| Comprobaciones | node:test, ESLint 9, Playwright 1.65 |
| Entorno | Node.js 24.x; versiones exactas fijadas en package-lock.json |

El [documento de arquitectura](docs/ARQUITECTURA.md) explica las rutas, la integración y las decisiones técnicas. La [guía de bases de datos](docs/BASES_DE_DATOS.md) describe SQL, RLS, validadores, índices y configuración.

## Instalación y configuración

Requisitos: Node.js 24.x con npm y servicios Supabase/Atlas dedicados o acceso autorizado a una configuración académica. Para pruebas de navegador se utiliza Microsoft Edge.

Desde la raíz del proyecto, en PowerShell:

```powershell
npm.cmd ci --cache .npm-cache
if (-not (Test-Path -LiteralPath '.env.local')) { Copy-Item .env.example .env.local }
```

Completar `.env.local` directamente en el equipo; no sobrescribir un archivo ya configurado ni copiar sus valores a Git, capturas, argumentos de comandos o documentación.

| Variable | Uso |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | URL HTTPS del proyecto Supabase |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Clave publicable del proyecto; nunca una clave administrativa |
| MONGODB_URI | URI SRV/TLS con el usuario de aplicación limitado a la base académica; contraseña codificada una sola vez |
| MONGODB_DB | Nombre de base: labtrace |

Las variables con prefijo NEXT_PUBLIC_ son públicas en el cliente. La URI MongoDB permanece en el servidor. Las contraseñas de login no forman parte de estas cuatro variables. La cuenta debe existir en Supabase Auth y estar autorizada por su UUID según la guía de bases; no se permite registro público automático.

Iniciar la aplicación y abrir **http://localhost:3000**:

```powershell
npm.cmd run dev
```

Para producción local:

```powershell
npm.cmd run build
npm.cmd start
```

La instalación no crea ni reinicializa bases de datos. La inicialización y la carga demostrativa son operaciones explícitas descritas en la guía; **no ejecutar seed sobre registros que se quieran conservar**. Los archivos next-env.d.ts y los tipos de rutas se generan al iniciar o compilar Next.js y no se versionan.

## Pruebas y validación

Resultados aprobados de la versión 1.0.0: **63 pruebas unitarias**, **15 escenarios de navegador** verificados en ejecuciones separadas, **4 escenarios de integración real** y **46 comprobaciones estructurales SQL**. También pasaron TypeScript, ESLint y la compilación de producción. El [informe de validación](docs/VALIDACION.md) diferencia cada ejecución y sus límites.

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run typecheck
npm.cmd run audit:secrets
```

Después de la instalación, ejecutar build antes de typecheck para generar los tipos de Next.js. Comprobaciones de navegador:

```powershell
npm.cmd run test:browser
node node_modules/playwright/cli.js test --config=playwright.scene.config.ts
```

La primera orden cubre acceso/seguridad y motor en los puertos 3100/3101 sin servicios reales; la segunda ejecuta solo cámara y formularios con fixtures locales y solicitudes interceptadas. La [comprobación de conexiones](scripts/check-connections.mjs) realiza lecturas y guarda únicamente indicadores sin secretos.

`npm.cmd run test:live` es una prueba de integración **explícita**, no un paso normal de instalación: requiere configuración temporal y crea/elimina únicamente sus registros TEST. No se ejecuta para obtener capturas ni debe repetirse sobre bases ajenas. No se guardan credenciales ni sesiones en las evidencias versionadas. Las variables SEED_* y RLS_TEST_* son temporales y no se necesitan para usar la aplicación.

## Capturas representativas

Todas las siguientes imágenes muestran registros demostrativos persistidos en los servicios reales, no datos de una institución. Se revisaron para publicación sin credenciales visibles.

### Dashboard

![Dashboard y gráficas con registros demostrativos](docs/evidencias/mejora-dashboard.png)

### Equipo seleccionado

![Equipo seleccionado y panel de información](docs/evidencias/mejora-equipo-seleccionado.png)

### Incidencias y conocimiento

![Gestión de incidencias demostrativas](docs/evidencias/mejora-incidencias.png)

![Procedimientos de la base de conocimiento](docs/evidencias/mejora-conocimiento.png)

[Inicio de sesión](docs/evidencias/mejora-login.png) · [Resumen de captura](docs/evidencias/mejora-interfaz.json).

Las imágenes con nombres de fixture/local y las pruebas aisladas están identificadas en el informe y no acreditan conexiones a la nube. Para regenerar capturas de solo lectura, con la app local en ejecución: `node scripts/capture-demo.mjs`; introducir las credenciales únicamente en la ventana local que abre el script.

## Seguridad, límites e infraestructura de producción

RLS permanece habilitado. Las rutas privadas verifican usuario y autorización; MongoDB solo se consulta desde el servidor mediante TLS. Las mutaciones comprueban origen, esquema y relaciones; se limita el cuerpo HTTP a 64 KiB. Las cookies son HttpOnly/SameSite y Secure en producción.

Los listados están limitados a 1,000 registros por entidad. Las relaciones entre proveedores se comprueban en el servicio, sin transacción distribuida ni FK entre nubes. El estado visual combina registros administrativos e incidencias; no detecta automáticamente fallos físicos. No hay benchmark de FPS ni certificación de hardware de baja capacidad.

Producción: **Vercel Hobby**, framework Next.js, rama main, Node.js 24.x, instalación npm ci y build npm run build. El responsable reportó que el primer despliegue terminó en 42 segundos y confirmó el login Supabase desde producción. Las variables NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, MONGODB_URI y MONGODB_DB están configuradas solo en Production, sin publicar sus valores. .vercelignore y .gitignore mantienen fuera los archivos locales, credenciales y resultados.

### Excepción temporal de red en Atlas

Durante el despliegue, las operaciones dependientes de MongoDB devolvieron 503; el responsable lo atribuyó provisionalmente al acceso de red. Se habilitó **0.0.0.0/0 temporalmente durante una semana**, el **6 de diciembre de 2026**, para la evaluación académica desde Vercel Hobby. Esta entrada acepta conexiones desde cualquier IP y es una excepción amplia, no una lista restringida de origen. Se conservan TLS, autenticación SCRAM, privilegios del usuario limitados a la base académica, RLS y protección de credenciales.

**Vencimiento estimado: 13 de diciembre de 2026, America/Ciudad_Juarez (UTC−7). La hora exacta de expiración no fue verificada.** El dato fue confirmado como estimación por el responsable; no se presume una hora ni se promete continuidad al caducar. La excepción no debe ampliarse, renovarse automáticamente ni hacerse permanente. Tras la evaluación debe retirarse y resolverse una conectividad acotada o dejar de operar la demostración si no existe una alternativa autorizada sin cargos. Esta actualización documental no cambia la entrada de Atlas.

La comprobación pública verificó login HTTP 200, redirección de páginas privadas al login y rechazo HTTP 401 de las API sin sesión. Evidencia: [produccion-publica.json](docs/evidencias/produccion-publica.json). Esto no demuestra por sí solo acceso autenticado a MongoDB desde Vercel.

### Cierre técnico de producción

La comprobación autenticada terminó correctamente el **7 de diciembre de 2026 a las 01:00:37.150 UTC**, con autenticación humana y recorrido automatizado de solo lectura. El [resultado real de producción](docs/evidencias/produccion-autenticada.json) registra las ocho comprobaciones aprobadas: **login, API autenticadas, dashboard, WebGL, explorador, selección de equipo, incidencias y soluciones**.

Conteos observados desde producción: **2 laboratorios, 40 equipos, 7 incidencias y 3 soluciones**. No se crearon, editaron o eliminaron registros ni se generaron nuevas capturas. El JSON revisado contiene únicamente procedencia, fecha, indicadores y conteos, sin credenciales, tokens, cookies o sesiones. Las capturas existentes conservan su procedencia local y no se presentan como capturas nuevas de Vercel.

La versión 1.0.0 queda técnicamente verificada con las pruebas previamente aprobadas (63 unitarias, 15 escenarios de navegador, cuatro de integración real y 46 comprobaciones SQL), publicación en GitHub y comprobación autenticada en producción. No se repitieron las pruebas anteriores para este cierre documental. Se mantiene la limitación operativa de la excepción temporal de Atlas y su vencimiento estimado indicado arriba; la redacción y entrega del documento universitario final utilizan la matriz y materiales consolidados en [VALIDACION.md](docs/VALIDACION.md).

Para repetir la comprobación únicamente cuando sea necesario: `node scripts/capture-demo.mjs --production-check`; iniciar sesión solo en la ventana Edge de la URL oficial. El recorrido bloquea mutaciones y no conserva credenciales ni genera capturas nuevas.
