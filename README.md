# LabTrace 3D
**Visualiza. Identifica. Resuelve.**

UNIA-001 · Versión objetivo 1.0.0 · Proyecto académico de Mauricio Antonio Murcia Aquino, Universidad Tecnológica de Ciudad Juárez, Ingeniería en Tecnologías de la Información e Innovación Digital, ITDMN11. Base de Datos en la Nube · Resultado de Aprendizaje de la Unidad 3 · Entrega: 7 de diciembre de 2026, 23:59 h.

Plataforma para representar laboratorios en 3D, administrar computadoras, registrar incidencias y conservar soluciones técnicas. La representación utiliza registros administrativos; no es telemetría ni un gemelo digital completo.

## Estado
Implementación local compilada y probada parcialmente. Pasan 31 pruebas unitarias/de validación y 12 de navegador. El motor real WebGL se probó con datos sintéticos aislados. **Supabase nuevo ya responde por HTTPS; faltan aplicar su SQL y configurar Auth, crear Atlas y verificar CRUD/persistencia, sesiones y RLS reales.** GitHub y Vercel quedan expresamente aplazados por el responsable académico.

[Informe y matriz de validación](docs/VALIDACION.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Modelo y configuración de las bases](docs/BASES_DE_DATOS.md).

## Tecnologías y requisitos
Monolito modular Next.js App Router, React, TypeScript, Tailwind, Three.js, React Three Fiber y Drei. Supabase Auth/SSR y PostgreSQL para administración; driver oficial MongoDB para incidencias y soluciones; Zod para entradas.

Instaladas: Next 16.5.0, React/React DOM 19.3.1, Fiber 9.8.2, Drei 10.7.9, Three 0.182.0, Supabase JS 2.120.0, Supabase SSR 0.12.7, MongoDB 7.10.0, Zod 4.6.7, TypeScript 5.9.3, Tailwind 4.3.5 y Playwright 1.65.2 para pruebas. El archivo package-lock.json conserva la resolución completa.

Entorno verificado: Windows, Node 24.12.0, npm 11.6.2 y Git 2.52.0.windows.1. package.json requiere Node 24.x.

## Instalación e inicio
Desde PowerShell en C:\dev\universidad\labtrace:

```powershell
npm.cmd ci --cache .npm-cache
if (-not (Test-Path -LiteralPath '.env.local')) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

Copia el archivo de ejemplo solamente si .env.local aún no existe; no sobrescribas configuraciones previas. Completa sus valores directamente en el editor. Sin configuración válida, la app muestra un error explícito y no expone los módulos privados.

Abrir http://localhost:3000. El acceso completo requiere una cuenta de demostración autorizada en el proyecto NUEVO de Supabase.

Variables:
- NEXT_PUBLIC_SUPABASE_URL: URL HTTPS del proyecto académico nuevo.
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave publicable del mismo proyecto.
- MONGODB_URI: URI SRV/TLS de un usuario limitado a labtrace.
- MONGODB_DB: labtrace.
- SEED_EMAIL / SEED_PASSWORD: cuenta autorizada, solo para carga y verificación local; no se necesitan en el servidor web ni en un futuro despliegue.

No uses service_role, credenciales anteriores o recursos empresariales. .env.local está excluido de Git. No envíes secretos por chat.

## Inicializar las bases
Sigue la [guía de configuración independiente](docs/BASES_DE_DATOS.md#configuración-de-los-proyectos-nuevos). Después de crear los proyectos, aplicar SQL y autorizar la cuenta:

```powershell
npm.cmd run db:mongo
npm.cmd run seed
npm.cmd run verify:cloud
```

db:mongo aplica validadores e índices. Si la cuenta de inicialización tiene privilegios adicionales, cambia después a la cuenta de ejecución limitada. seed carga 2 laboratorios, 40 equipos, 6 incidencias y 3 soluciones DEMO. verify:cloud consulta los servicios reales, cuenta registros y comprueba referencias y validadores sin modificar datos. Estos tres comandos están preparados pero **no se han ejecutado con servicios reales**.

El seed usa IDs fijos: restablece los datos administrativos DEMO y conserva documentos MongoDB ya cargados. No ejecutarlo sobre datos reales. Retira SEED_EMAIL y SEED_PASSWORD cuando termines la verificación.

## Comprobaciones
```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd run test:browser
npm.cmd run audit:secrets
```

Las pruebas de navegador requieren Microsoft Edge instalado. Compilan y ejecutan la app en .next-browser-tests, con variables de servicios vacías desde la compilación, en 127.0.0.1:3100, y una aplicación de prueba aislada en 3101 que importa el motor original. Los datos sintéticos y el acceso sin autenticación de esa aplicación pertenecen SOLO a tests/scene-app; esa ruta no existe en la app de producción. No utilizan perfiles personales de navegador. Deben estar libres ambos puertos.

El informe JSON se genera en test-results/browser-results.json. Las dos capturas seleccionadas están en docs/evidencias. La prueba que desactiva WebGL genera deliberadamente un mensaje de error del renderer; su resultado esperado es mostrar la alternativa.

audit:secrets revisa archivos actuales e historial local buscando patrones de claves y URI privadas, sin imprimir valores. No sustituye la revisión previa a una publicación futura.

Se verificó npm.cmd ci --offline --cache .npm-cache --no-audit utilizando la caché local. Para instalar en otro equipo, npm ci requiere acceso autorizado al registro.

## Seguridad e integridad
Toda operación privada verifica usuario en Supabase y pertenencia a cuentas_autorizadas. RLS protege las dos tablas principales. MongoDB opera exclusivamente en Node.js del servidor con TLS. Cookies HttpOnly, SameSite=Lax y Secure en producción. Entradas estrictas con Zod, límite de lectura de 64 KiB y comprobación de origen. Errores sin secretos y respuestas sin caché.

PostgreSQL impide borrar laboratorios con equipos. El servicio comprueba incidencias antes de borrar equipos y soluciones antes de borrar incidencias. Estas comprobaciones entre proveedores **no son claves foráneas ni transacciones distribuidas** y tienen una ventana de concurrencia.

## Límites y pendientes
- Conectividad, autenticación real, CRUD, RLS, recarga persistente e integración con datos reales pendientes.
- Listados y dashboard limitados a 1,000 registros por entidad; sin paginación de servidor. El dashboard resume ese conjunto, no una población ilimitada.
- Escena probada con dos estaciones sintéticas; rendimiento con un laboratorio completo y dispositivos modestos pendiente.
- Ajuste de posiciones mediante formularios; no hay detección avanzada de colisiones ni editor de arrastre.
- Las soluciones relacionadas usan categoría y etiquetas presentes en las soluciones vinculadas.
- Publicación y despliegue no autorizados por ahora. No hay remoto ni URL pública.
- ESLint 9.39.5 emitió aviso de fin de soporte; ejecuta correctamente con la configuración actual. No se hicieron actualizaciones mayores ajenas al alcance.

## Git y futura publicación
El repositorio local tiene commits. Las operaciones autorizadas requirieron confianza Git limitada al directorio para cada comando debido al propietario original del sandbox. No se modificó safe.directory global ni ninguna ACL.

Antes de publicar, cuando se autorice: volver a revisar secretos e historial, confirmar cuenta académica, comprobar límites gratuitos vigentes, configurar variables y validar la red Vercel–Atlas. Cualquier excepción de red amplia requiere autorización separada. No se han contratado recursos ni realizado despliegues.

Supabase: diagnóstico de conexión sin mostrar valores con npm.cmd run check:supabase. Tras crear y autorizar la cuenta DEMO, npm.cmd run verify:supabase comprueba sesión y lecturas sin depender de Atlas. Ver la guía de SQL Editor al final de BASES_DE_DATOS.md.
