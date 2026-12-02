# FlowBoard v1.0.0-rc.3 — Invitaciones y registro

Actualización incremental sobre el proyecto v1.0.0-rc.2 entregado por el usuario. No reemplaza wrangler.jsonc, wrangler.staging.json, package-lock.json ni secretos. No agrega dependencias ni migraciones.

## Cambios
- Ambos formularios de invitación admiten correo opcional. Sin correo, cualquier cuenta Google verificada puede aceptar una sola vez. Con correo, se compara sin distinguir mayúsculas. Se mantienen los siete días de vigencia.
- Se distinguen invitaciones inválidas, usadas, vencidas, revocadas, de proyectos archivados y destinadas a otra cuenta. Si coinciden varios motivos, prevalece el estado de revocación, uso o expiración antes que el destinatario. No se divulga el correo autorizado a terceros.
- Al autenticarse con un enlace, se valida la invitación antes de registrar al usuario. La escritura de cuenta, membresía, consumo del enlace y sesión usa un lote transaccional de D1 con guardia de validez. Una cuenta incorrecta no consume el enlace. Para usuarios ya autenticados, se conserva el endpoint de aceptación con comprobaciones transaccionales existentes.
- En caso de error, se conserva el enlace válido estructuralmente para cambiar de cuenta; también se puede continuar sin aceptar. OAuth solicita seleccionar cuenta.

## Registro configurable
Sin configuración adicional se mantiene OPEN (compatibilidad). Para restringir nuevos usuarios en staging, agregar a `vars` de `wrangler.staging.json` sin eliminar `GOOGLE_CLIENT_ID`:

```json
"REGISTRATION_MODE": "INVITE_ONLY"
```

Los usuarios previamente registrados siguen pudiendo ingresar. Para iniciar un ambiente vacío, autorizar un correo de confianza con `REGISTRATION_ALLOWED_EMAILS` (lista separada por comas, comparar sin distinguir mayúsculas). Configurar como secreto si se prefiere no incluir correos en vars. No es un rol global ni elimina usuarios existentes. No cambia los permisos de creación de espacios. Una invitación abierta sigue permitiendo un registro, aunque el modo sea INVITE_ONLY. Probar con una cuenta no registrada sin invitación. No desplegar producción aún.

## Validación
Descomprimir encima de rc.2. Ejecutar `npm install` (sin force), `npm run validate`, `npm run dev`, `npm run smoke` en otra terminal. Probar ambos formularios, cuentas equivocadas/correctas, uso único, invitaciones vencidas/revocadas, invitación abierta y registro restringido. Para staging ejecutar `npm run staging:check` y, tras validar, `npm run staging:deploy`. No requiere `db:local` o `db:remote` si las 13 migraciones ya están aplicadas.

60 pruebas Node/SQLite superadas (4 nuevas); sintaxis TS revisada. Compilación Angular y tipado Worker pendientes por dependencias ausentes en el entorno. OAuth real, UI y D1 remoto pendientes. No se ejecutó ningún despliegue.
