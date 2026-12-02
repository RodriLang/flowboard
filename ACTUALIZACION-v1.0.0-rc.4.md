# FlowBoard v1.0.0-rc.4 — Administración global

Actualización incremental sobre rc.3, basada en el ZIP real rc.2 más la entrega rc.3. No sobrescribe configuración real ni lockfile. No cambia dependencias.

## Instalación
1. Detener Wrangler, guardar cambios en Git y descomprimir sobre rc.3.
2. `npm install`, `npm run validate`, `npm run db:local`.
3. Agregar a `.dev.vars` `SUPER_ADMIN_EMAILS="tu-correo-google"`. Iniciar con `npm run dev`, cerrar sesión e ingresar con la cuenta autorizada. La promoción se guarda en D1 por identidad Google y no otorga membresías de proyectos. Retirar el correo de la variable tras confirmar la promoción. No usar correos ajenos o compartidos. La lista también permite el registro inicial aun en INVITE_ONLY.
4. Ejecutar `npm run smoke` en otra terminal; comprobar el panel Administración general con una cuenta normal y una administradora.
5. Para staging, agregar temporalmente `SUPER_ADMIN_EMAILS` dentro de `vars` del archivo real `wrangler.staging.json` (sin modificar Client ID ni otros valores). `npm run staging:check`, `npm run staging:db:list`, `npm run staging:db:apply`, `npm run staging:deploy`. Cerrar sesión e ingresar con la cuenta autorizada. Retirar la variable y volver a desplegar staging una vez verificada la promoción persistente.

## Comportamiento
- Panel global exclusivo de SUPER_ADMIN: usuarios, espacios, proyectos (solo metadatos), auditoría administrativa y suma de bytes registrados en D1 (incluye pendientes/deleting; no es medición física de R2).
- Habilitar/deshabilitar cuentas normales y revocar sesiones. Deshabilitar conserva membresías y datos, elimina sesiones e impide crear nuevas. No se permite deshabilitar ni revocar sesiones de otros superadministradores desde el panel.
- Política de creación de espacios ALL (predeterminada) o SUPER_ADMIN. No afecta espacios existentes ni creación de proyectos dentro de un espacio propio ya existente. La base comprueba la política al insertar; el estado visual de una sesión antigua puede requerir recarga.
- No se ofrece promoción/democión desde UI. La lista de bootstrap debe retirarse tras el alta y las promociones persistentes requieren procedimiento administrativo separado para revocarse. No se modifica REGISTRATION_MODE desde UI (se muestra el valor del ambiente).
- La migración 0014 conserva los registros existentes y crea los roles, configuración, auditoría y triggers. No ejecutar migraciones remotas de producción aún.

## Validación y límites
65 pruebas Node/SQLite aprobadas; 47 archivos TS parseados sin errores sintácticos. No se pudo compilar Angular ni comprobar tipos completos del Worker por dependencias ausentes. No se ejecutaron pruebas HTTP autenticadas ni OAuth real ni despliegues. Las sesiones deshabilitadas se invalidan para nuevas solicitudes; los guardados protegidos también comprueban el estado de cuenta. Solicitudes ya iniciadas en rutas no protegidas transaccionalmente siguen pendientes de auditoría. No se agregaron cuotas, limpieza R2, administración destructiva/transferencia de espacios, ni auditoría integral de endpoints. Probar instalación limpia y permisos reales antes de producción.
