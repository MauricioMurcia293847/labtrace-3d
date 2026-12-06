# LabTrace 3D
**Visualiza. Identifica. Resuelve.**

UNIA-001 · Versión objetivo 1.0.0 · Mauricio Antonio Murcia Aquino · UTCJ · Ingeniería en Tecnologías de la Información e Innovación Digital · ITDMN11 · Base de Datos en la Nube.
Entrega: 7 de diciembre de 2026, 23:59 h.

Representación 3D interactiva de laboratorios, activos, incidencias y soluciones. Utiliza registros administrativos; no es telemetría ni un gemelo digital completo.

## Estado real
Aplicación local conectada a **Supabase y MongoDB Atlas reales**, con 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones sintéticas DEMO persistidas. CRUD de las cuatro entidades, ciclo de incidencias, expediente y explorador con 20 estaciones verificados contra nube.

37 pruebas unitarias y 12 pruebas locales de navegador pasan. Los cuatro escenarios live están verificados: tres en la etapa anterior y la cuarta prueba repetida con éxito tras corregir la cuenta sin autorización. GitHub y Vercel no están autorizados; no existe despliegue público.

[Informe y matriz de cumplimiento](docs/VALIDACION.md) · [Bases y configuración](docs/BASES_DE_DATOS.md) · [Arquitectura](docs/ARQUITECTURA.md).

## Tecnologías
Next 16.5.0, React/React DOM 19.3.1, TypeScript 5.9.3, Tailwind 4.3.5, Three 0.182.0, Fiber 9.8.2, Drei 10.7.9, Supabase JS 2.120.0/SSR 0.12.7, MongoDB 7.10.0 y Zod 4.6.7. Playwright 1.65.2 solo para pruebas. Versiones completas en package-lock.json.

Entorno probado: Windows, Node 24.12.0, npm 11.6.2 y Git 2.52.0.windows.1. Se requiere Node 24.x.

## Instalación y ejecución
Desde C:\dev\universidad\labtrace:
```powershell
npm.cmd ci --cache .npm-cache
if (-not (Test-Path -LiteralPath '.env.local')) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

Configurar variables directamente en .env.local, sin pegarlas en chat ni Git. Abrir http://localhost:3000 e iniciar sesión con la cuenta DEMO autorizada. El archivo local existente no debe sobrescribirse.

Variables normales:
- NEXT_PUBLIC_SUPABASE_URL: URL HTTPS del proyecto independiente.
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave publicable; nunca service_role.
- MONGODB_URI: URI SRV/TLS de cuenta readWrite limitada a labtrace.
- MONGODB_DB: labtrace.

Variables temporales de pruebas:
- SEED_EMAIL / SEED_PASSWORD: cuenta DEMO autorizada.
- RLS_TEST_EMAIL / RLS_TEST_PASSWORD: segunda cuenta confirmada, SIN cuentas_autorizadas; temporales para repetir esa prueba ya verificada.
- MONGODB_INIT_URI: opcional, solo si una migración futura requiere privilegios de inicialización separados. La aplicación no la utiliza.

Retirar las variables temporales tras las pruebas. La app normal solo usa las cuatro variables de conexión. .env.local está ignorado y no versionado.

## Bases y demostración
Supabase almacena laboratorios/equipos y autorización; Atlas almacena incidencias/soluciones. El UUID del equipo enlaza ambas. [Guía de configuración y seguridad](docs/BASES_DE_DATOS.md).

```powershell
npm.cmd run db:mongo
npm.cmd run seed
npm.cmd run verify:supabase
npm.cmd run verify:cloud -- --save
```

La inicialización crea validadores/índices y evita collMod cuando el esquema ya coincide. Se ejecutó y repitió con readWrite, sin ampliar permisos. Un cambio futuro de validador puede requerir una credencial de inicialización separada.

El seed usa IDs fijos y upserts: restablece laboratorios/equipos DEMO y conserva los documentos MongoDB existentes. Se ejecutó dos veces y conservó los conteos 2/40/6/3. No usarlo para datos reales ni para preservar modificaciones DEMO deliberadas.

## Pruebas
```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:browser
npm.cmd run build
npm.cmd run test:live
npm.cmd run audit:secrets
```

test:browser compila sin servicios en .next-browser-tests y usa puertos 3100/3101. test:live necesita la compilación normal, ambas bases y las variables temporales; utiliza 3102–3104. Requieren Microsoft Edge instalado.

Las pruebas live crean registros TEST sintéticos, prueban CRUD y restricciones y eliminan solo sus propios identificadores. Generan evidencia en docs/evidencias y resultados detallados en test-results, excluido de Git. No guardan tokens, trazas ni perfiles de sesión. Incluyen fallos de conexión controlados solo en procesos locales, sin modificar los servicios ni sus listas de red.

## Seguridad y límites
RLS permanece habilitado. Todas las operaciones privadas verifican sesión y autorización. MongoDB corre solo en servidor Node.js por TLS. Cookies HttpOnly/SameSite y Secure en producción; Zod estricto, comprobación de origen, lectura HTTP limitada y errores sin secretos.

Las referencias entre proveedores se comprueban en el servicio; no son FK ni transacciones distribuidas y tienen ventanas de concurrencia. Los listados/dashboard están limitados a 1,000 registros. Se verificaron 20 estaciones reales por laboratorio en navegador; no hay benchmark de hardware modesto. La rama de segunda cuenta authenticated sin autorización está verificada; la renovación tras expiración prolongada sigue pendiente.

## Evidencias y publicación
[Explorador conectado a nube](docs/evidencias/nube-explorador-3d.png) · [Expediente del ciclo](docs/evidencias/nube-expediente-ciclo.png) · [Conteos persistidos](docs/evidencias/persistencia-nube.json).

Los registros son sintéticos, pero la persistencia es real. Las imágenes de motor-3d-local.png/login-local.png pertenecen a pruebas locales previas y están diferenciadas en el informe.

Repositorio únicamente local. Publicación, GitHub y Vercel requieren autorización posterior. No se ampliaron IP de Atlas ni privilegios del usuario de aplicación, no se contrataron servicios y no se modificaron configuraciones globales.

## Revisión visual y capturas
La última iteración refina interfaz, dashboard y laboratorio WebGL conservando las bases y operaciones actuales. Los comentarios en español explican la lógica propia para la defensa académica. Validaciones y límites en [VALIDACION.md](docs/VALIDACION.md#última-iteración-interfaz-motor-3d-y-documentación-interna-2026-12-06).

Para capturas reales, con la app ejecutándose en localhost:3000: `node scripts/capture-demo.mjs`. Iniciar sesión únicamente en la ventana local; el recorrido restante es automático y no modifica registros. Para repetir solo cámara y formularios aislados: `node node_modules/playwright/cli.js test --config=playwright.scene.config.ts`. No repetir seed ni pruebas live para generar imágenes.
