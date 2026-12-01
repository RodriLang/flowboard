# FlowBoard v0.5.0 — Notificaciones y menciones

Actualización incremental sobre la entrega v0.4.0. Conserva configuración Wrangler, secretos, migraciones previas y datos. Guardar cambios locales en Git antes de extraer. No incluye node_modules, dist, .dev.vars ni .wrangler.

## Funcionalidad
- Campana global en la barra superior, contador de pendientes y panel responsive de las últimas 50 notificaciones. Marcar una o todas como leídas, filtrar sin leer, abrir ticket.
- Avisos internos de nueva asignación, comentario, mención y cambio efectivo de columna. No se notifica al autor de la acción. Comentarios y cambios de columna avisan al creador y al responsable actuales; una mención tiene prioridad sobre el aviso de comentario para el mismo destinatario. Al asignar y cambiar estado simultáneamente se pueden generar dos avisos distintos.
- Selector de integrantes en comentarios que inserta `@correo` como mención; también se puede escribir manualmente, separando con espacios. Solo se notifican integrantes actuales. No es autocompletado mientras se escribe.
- Consulta autenticada cada 30 segundos mientras la pestaña está visible. No incluye push, correo, WebSockets, paginación ni políticas de caducidad del historial. Los avisos se generan desde esta versión, no retroactivamente.
- Las notificaciones se escriben en el mismo lote D1 que la mutación y se consultan con pertenencia vigente al proyecto. El borrado del ticket elimina sus avisos. Un usuario que vuelve a ingresar a un proyecto puede volver a ver sus avisos anteriores.
- Versión dinámica desde package.json, visible en el pie del menú lateral y en el login.

## Validación local
```powershell
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev
```
Probar con dos usuarios distintos en un mismo proyecto: crear/asignar ticket, agregar comentario con mención, mover a otra columna, abrir notificación y marcar leída. Verificar que reordenar en una misma columna no genere aviso, que el autor de la acción no se notifique y que revocar acceso quite visibilidad. Probar modo oscuro y pantalla móvil.

## Producción
Respaldar D1 antes de migrar, luego:
```powershell
npm run db:remote
npm run deploy
```
No cambiar credenciales ni bindings. La nueva migración es 0005_notifications.sql. Mantener las anteriores intactas.

## Validación efectuada
13 pruebas SQLite superadas (9 anteriores + 4 nuevas). Sintaxis TypeScript revisada en 22 archivos mediante transpileModule. No se instalaron las dependencias Angular/Wrangler en el entorno de entrega; compilación completa, comprobación de tipos y pruebas reales de navegador/Cloudflare pendientes. Base reconstruida a partir de los ZIP anteriores, no del repositorio actual.
