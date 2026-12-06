# Arquitectura
## Propósito y límites
LabTrace 3D administra activos tecnológicos e incidencias académicas y conserva conocimiento. La escena representa registros administrativos, sin telemetría.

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
- tests: pruebas unitarias sin dependencias.

```mermaid
flowchart LR
 U[Navegador: interfaz y escena 3D] --> N[Next.js: páginas y API Node.js]
 N --> A[Supabase Auth: verificar usuario]
 N --> P[(Supabase PostgreSQL)]
 N --> M[(MongoDB Atlas)]
 P --> I[Integración del lado servidor]
 M --> I
 I --> U
```

## Flujo del explorador
GET /api/explorador/:id obtiene laboratorio y equipos desde PostgreSQL. Una consulta MongoDB con equipo_id $in recupera las incidencias del conjunto completo. integrate agrupa por UUID y calcula estados. No se realiza una consulta por equipo. Si una fuente falla, la API devuelve error y el cliente elimina el modelo disponible para no presentar verde por falta de información.

Precedencia con ambas fuentes disponibles: fuera de servicio → incidencia activa → mantenimiento → operativo. Si falta una fuente, desconocido/error explícito. Resolver una incidencia conserva el rojo si quedan otras activas.

La escena se carga con dynamic y ssr:false. Emplea modelos geométricos de escritorio, monitor, teclado, torre y silla; piso y dos paredes. OrbitControls implementa giro, zoom y desplazamiento. Hay etiquetas, selección, panel contextual, reinicio de cámara y listado alternativo. Todo esto está implementado en código y pendiente de verificación WebGL.

## API
- GET/POST /api/{laboratorios|equipos|incidencias|soluciones}
- GET/PUT/DELETE /api/{entidad}/:id
- GET /api/explorador/:laboratorioUUID
- GET /api/expediente/:equipoUUID
- POST /api/auth: correo y contraseña
- DELETE /api/auth: cerrar sesión

PUT recibe la representación editable completa; no acepta operadores MongoDB arbitrarios. Formularios visibles en español. Validaciones estrictas, cuerpo máximo de 64 KiB y comprobación de Origin en mutaciones. Autenticación verificada con getUser, después autorización con es_autorizado. Sin autorización pública de escritura.

## Decisiones
Se usa @supabase/ssr para transportar la sesión mediante cookies y @supabase/supabase-js en seed. No se utiliza clave privilegiada de Supabase. El cliente MongoDB conserva un pool de hasta 5 conexiones por instancia y restablece la promesa tras errores. El nombre de base está fijado a labtrace y se exige SRV/TLS.

Proxy renueva sesión y establece cookies HttpOnly, SameSite=Lax y Secure en producción. El cliente de rutas aún requiere aplicar estas opciones explícitas también en el login; actualización bloqueada por permisos. La API y páginas vuelven a verificar autorización independientemente del proxy.

No se añadieron bibliotecas de UI, estado global, ORM, microservicios ni P2. Pruebas con node:test evitan dependencia adicional. Las versiones están declaradas pero su compatibilidad de instalación no se pudo verificar.

## Referencias consultadas
- [Next.js: instalación y requisitos](https://nextjs.org/docs/app/getting-started/installation).
- [React Three Fiber: relación entre versiones React y Fiber](https://r3f.docs.pmnd.rs/getting-started/installation).
- [Supabase: cliente SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client).
- [Next.js en npm](https://www.npmjs.com/package/next?activeTab=versions).
- [Driver MongoDB en npm](https://www.npmjs.com/package/mongodb).

Las referencias fundamentan el diseño; no son evidencia de compilación o conectividad de esta aplicación.
