# FlowBoard 1.0.0-rc.1 — preparación de candidata

Base: 0.12.2 reconstruida desde las entregas. Sin migraciones nuevas ni dependencias nuevas. No sustituye la configuración real ni el lockfile. Esta candidata no está certificada para producción.

## 1. Validación local obligatoria

```powershell
npm install
npm run validate
npm run db:local
npm run dev
```
En otra terminal: `npm run smoke -- http://localhost:8787`. Si falla algún paso, detener el proceso y corregirlo. Revisar y versionar package-lock.json. Las pruebas Node usan SQLite, no el servicio D1 remoto. El smoke no usa credenciales ni modifica datos.

## 2. Staging (solo cuando se decida iniciar pruebas remotas)

No ejecutar estos comandos todavía si se desea seguir exclusivamente en local. No usar `npm run db:remote` ni `npm run deploy` para staging.

1. Crear recursos separados en la cuenta correcta (`npx wrangler whoami`):
   - `npx wrangler d1 create flowboard-staging`
   - `npx wrangler r2 bucket create flowboard-staging-attachments`
2. Copiar `wrangler.staging.example.json` a `wrangler.staging.json` en la raíz. Completar UUID de D1 y client ID OAuth propios de staging. No habilitar acceso público al bucket. Revisar visualmente los recursos en el panel de Cloudflare: el script solo compara la configuración local, no certifica la identidad remota.
3. Crear cliente OAuth web separado en Google, con URI de redirección exacta `https://flowboard-staging.<subdominio-real>.workers.dev/api/auth/callback`. Usar el subdominio confirmado en Cloudflare. Añadir usuarios de prueba si el consentimiento sigue en modo Testing. No reutilizar el secreto productivo.
4. Ejecutar `npm run staging:check`, luego `npm run staging:db:list`, `npm run staging:db:apply` y nuevamente `npm run staging:db:list`. Revisar que las 13 migraciones estén aplicadas. Si se pide confirmación, verificar el destino antes de aceptar.
5. `npm run staging:secret` (introducir el secreto del cliente OAuth de staging) y `npm run staging:deploy`. Si Wrangler pide crear el Worker, confirmar exclusivamente flowboard-staging. Si se prueba GitHub, configurar un secreto independiente según el README y un repositorio de prueba; no conectar webhooks de producción.
6. Ejecutar `npm run smoke -- https://<url-real-staging>` y probar OAuth con cuentas de prueba. No copiar datos personales de producción sin autorización.

## 3. Aceptación manual (registrar resultados y evidencias)

| Caso | Resultado esperado |
|---|---|
| Administrador, integrante y lector | Acciones limitadas por rol, también mediante API |
| Usuario ajeno al proyecto | No puede acceder por URL directa a ticket, adjunto, búsqueda o planificación |
| Invitación ligada a correo | Solo la cuenta correcta acepta; revocada/vencida rechazada |
| Dos usuarios editan el mismo ticket | Conflicto visible, borrador conservado |
| Dos usuarios mueven un ticket | No hay sobrescritura silenciosa |
| Reintento de creación | No duplica ticket en el mismo formulario |
| Operación masiva con revisión obsoleta | Se rechaza completa |
| Proyecto archivado | Solo lectura; restauración por administrador |
| Papelera | Restauración con comentarios y adjuntos |
| R2 | Subida, descarga, vista previa y eliminación según permisos; acceso anónimo rechazado |
| Notificaciones | Comentarios, menciones y seguidores sin duplicación |
| Sesión revocada | Siguiente solicitud protegida rechazada |
| GitHub | Webhook válido en staging, inválido rechazado |
| Pantallas estrechas, teclado y modo oscuro | Sin controles inaccesibles; foco visible |
| Pérdida de conexión | Borrador conservado y reintento disponible |

## 4. Recuperación y producción (no ejecutar aún)

Probar actualización de una base D1 desechable que tenga únicamente la migración 0001 y datos sintéticos. Usar un config de prueba independiente; no apuntar al UUID productivo. Verificar datos e integridad tras aplicar las 12 restantes. Probar exportación e importación en otra base desechable; D1 export no respalda R2. Para R2, documentar y probar copia y recuperación separadas de objetos y metadatos coherentes. No restaurar un SQL directamente sobre producción sin ensayo. Antes del despliegue final, detener escrituras, exportar D1, guardar respaldo fuera del repositorio y confirmar plan de recuperación, migraciones y compatibilidad del Worker anterior. Mantener producción v0.1.0 hasta que aceptación, compilación, seguridad y recuperación estén aprobadas.

## 5. Pendientes de bloqueo de lanzamiento

- Compilación Angular y tipos Worker con dependencias reales.
- Auditoría autenticada de todos los endpoints y concurrencia de extremo a extremo.
- Pruebas reales D1/R2, cuotas globales y limpieza de objetos huérfanos.
- Política de registro: actualmente OAuth permite crear cuentas y espacios propios; las invitaciones restringen acceso a proyectos existentes, no registro global.
- Revisión de accesibilidad en navegador, pruebas multiusuario y recuperación de respaldo.

No se realizó ningún despliegue. Las pruebas nuevas verifican aislamiento de configuración; no sustituyen pruebas de infraestructura real.
