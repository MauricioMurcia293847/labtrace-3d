# LabTrace 3D
**Visualiza. Identifica. Resuelve.**

UNIA-001 · Versión objetivo 1.0.0 · Proyecto académico de Mauricio Antonio Murcia Aquino, UTCJ, Ingeniería en Tecnologías de la Información e Innovación Digital, ITDMN11. Materia: Base de Datos en la Nube. Resultado de Aprendizaje de la Unidad 3. Entrega: 7 de diciembre de 2026, 23:59 h.

Representación digital interactiva de laboratorios vinculada con activos e incidencias. Conserva diagnósticos y soluciones para reutilizar conocimiento. No es un gemelo digital con telemetría.

## Estado real
Código inicial preparado, **aún sin compilar ni validar como aplicación funcional**. Instalación bloqueada por red restringida (EACCES). El entorno también rechazó modificar/eliminar archivos creados durante la sesión. No hay servicios configurados, persistencia de nube verificada, publicación ni despliegue.

14 pruebas de funciones puras pasaron; cuatro prueban un módulo auxiliar de restricciones todavía no conectado al servicio. Esto no demuestra CRUD, autenticación o integridad en servicios reales. Consulta [VALIDACION](docs/VALIDACION.md) antes de evaluar la entrega.

## Arquitectura y tecnologías
Monolito modular Next.js App Router con React, TypeScript, Tailwind, Three.js, React Three Fiber, Drei, Zod, Supabase Auth/SSR y driver MongoDB. MongoDB se utiliza exclusivamente en rutas y servicios Node.js del servidor. El motor recibe datos normalizados.

Versiones declaradas, NO instaladas: Next 16.5.0, React/React DOM 19.3.1, Fiber 9.8.2, SSR Supabase 0.12.7, MongoDB 7.10.0. Drei 10.x, Three 0.182.x, Supabase JS 2.x, Zod 4.x, TypeScript 5.x y Tailwind 4.x están restringidos en package.json. La resolución real y compatibilidad completa están pendientes.

Node verificado: 24.12.0. npm.cmd: 11.6.2. Git: 2.52.0.windows.1.

## Instalación y ejecución
Desde PowerShell en C:\dev\universidad\labtrace, con acceso de red y escritura habilitados:

```powershell
npm.cmd install
Copy-Item .env.example .env.local
```

Completa .env.local directamente en tu editor; nunca pegues secretos en el chat. La primera instalación debe generar package-lock.json, que se revisará y versionará. No se generó un bloqueo ficticio. Después, utiliza npm.cmd ci para reproducir la instalación.

Variables:
- NEXT_PUBLIC_SUPABASE_URL: URL HTTPS del proyecto NUEVO LabTrace.
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave pública del mismo proyecto.
- MONGODB_URI: conexión Atlas SRV con TLS; usuario restringido a labtrace.
- MONGODB_DB: labtrace.
- SEED_EMAIL / SEED_PASSWORD: cuenta de demostración, solo necesarias durante la carga. Retirarlas del archivo tras cargar; no configurarlas en Vercel.

### Supabase
1. Crear un proyecto independiente LabTrace en un plan gratuito disponible. No reutilizar recursos ni credenciales.
2. Ejecutar supabase/migrations/001_labtrace.sql desde SQL Editor.
3. Desactivar registro público y crear una cuenta de demostración mediante Auth. Insertar su UUID en cuentas_autorizadas usando el ejemplo comentado al final del SQL.
4. Configurar las dos variables públicas en .env.local. No usar service_role.

### Atlas
1. Crear proyecto y clúster gratuitos dedicados, si la cuenta dispone de capacidad gratuita. No contratar servicios.
2. Crear usuario readWrite exclusivamente para labtrace. Para inicializar validadores e índices, verificar los privilegios requeridos y utilizar temporalmente una cuenta de inicialización limitada a esta base; no usarla para la aplicación.
3. Permitir únicamente la IP de desarrollo requerida. No modificar listas de otros proyectos.
4. Completar MONGODB_URI y ejecutar:

```powershell
npm.cmd run db:mongo
npm.cmd run seed
npm.cmd run dev
```

Abrir http://localhost:3000 e iniciar sesión con la cuenta autorizada. El seed usa IDs fijos y datos DEMO: 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones. Reejecutarlo restablece los datos administrativos DEMO y conserva documentos MongoDB existentes. No ejecutarlo sobre registros reales.

## Pruebas
```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

Las pruebas unitarias funcionan sin instalar dependencias usando node --test tests/*.test.mjs. Existe una comprobación sintáctica parcial con node --experimental-vm-modules scripts/check-source.mjs; usa APIs experimentales SOLO como herramienta local de diagnóstico, no como dependencia de producción. No analiza TSX ni sustituye tsc.

Validación real pendiente: CRUD, RLS, sesión y renovación, selección WebGL, eliminación con referencias, recarga persistente, errores de conexión y despliegue. No hay evidencias visuales ni de nube todavía.

## Publicación y despliegue
Requiere autorización de la cuenta académica y autenticación. No hay remoto configurado. Antes de publicar:
1. Resolver bloqueos locales, generar lock y ejecutar todas las verificaciones.
2. Revisar archivos e historial buscando secretos. .env.local está excluido.
3. Crear labtrace-3d únicamente en la cuenta académica autorizada.
4. Revisar las condiciones y límites gratuitos vigentes de Vercel y Atlas; no activar recursos facturables.
5. Configurar las cuatro variables de conexión en Vercel y las URL de Auth correspondientes.
6. Verificar conectividad entre Vercel y Atlas. Si requiere acceso de red amplio, comunicar riesgo y alternativas y obtener autorización ANTES de aplicarlo. No se ha aplicado ninguna excepción.
7. Desplegar, ejecutar pruebas reales y guardar evidencias y enlaces en docs/VALIDACION.md.

## Limitaciones conocidas
- No hay package-lock.json porque no se pudieron descargar metadatos de dependencias.
- Código TSX, tipos, compilación y lint pendientes; no se garantiza ejecución hasta resolverlos.
- Consulta de listados limitada a 1,000 registros por entidad; búsquedas y filtros locales.
- Las referencias entre PostgreSQL y MongoDB se comprueban en el servidor, sin transacción distribuida. Existe una ventana de concurrencia entre comprobación y escritura. Acceso SQL directo autorizado también puede eludir las comprobaciones MongoDB del servicio.
- Preselección de solución por URL pendiente; el formulario permite seleccionar manualmente una incidencia resuelta y copiar su resolución.
- La sugerencia de soluciones del expediente usa categoría; afinidad por etiquetas pendiente.
- Ajustes finales de cookies de sesión y formularios pendientes de aplicar por bloqueo de escritura. Ver docs/VALIDACION.md.
- El dashboard aún ordena actividad por creación de incidencia, no por último evento.
- Sin funcionalidades P2 ni servicios de pago.

Documentación: [Arquitectura](docs/ARQUITECTURA.md), [Bases de datos](docs/BASES_DE_DATOS.md), [Validación e informe de cierre](docs/VALIDACION.md).
