# FlowBoard 0.9.0 — Administración y recuperación

Actualización incremental sobre 0.8.1 reconstruida de las entregas anteriores. Guardar cambios locales en Git antes de extraer. No reemplaza la configuración de Wrangler, secretos ni migraciones previas. Revisar diferencias, especialmente package.json.

- Administración en la barra superior del proyecto, solo para administradores: nombre, descripción, archivo/restauración del proyecto, invitaciones y recuperación.
- Invitaciones: vínculo opcional a correo verificado, estado, vencimiento, revocación. Generar un enlace nuevo para reemplazar uno revocado; los enlaces originales no se guardan en texto plano. Los enlaces abiertos existentes siguen vigentes hasta vencimiento/revocación. No se envía correo automáticamente.
- Archivar o enviar a papelera desde el detalle del ticket (administrador); recuperar desde Administración. Se conservan las asociaciones y comentarios. No hay purga definitiva ni caducidad automática. Los datos eliminados físicamente antes de 0.9.0 no son recuperables con esta función.
- Los proyectos archivados permanecen identificados en la navegación, con tablero de solo lectura. Se revocan invitaciones pendientes y se excluyen de Mis tareas. Las transiciones automáticas de GitHub no mueven tickets ocultos ni de proyectos archivados; pueden seguir registrándose eventos de desarrollo.
- Las listas de recuperación e invitaciones muestran hasta 200 registros; paginación pendiente. Los tickets ocultos conservan las restricciones de integridad de columna y responsable.

## Validación local
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev

## Producción
Antes de migrar, detener escrituras del equipo y exportar D1 (verificar que el archivo SQL exista y tenga contenido):
`npx wrangler d1 export flowboard --remote --output=flowboard-backup-pre-0.9.0.sql`
Guardar ese archivo de forma privada, fuera de Git. Probar restauración en una base separada antes de considerar validado el respaldo. No importar sobre producción sin un procedimiento de recuperación revisado.

Después de pruebas locales: `npm run db:remote` y `npm run deploy`.

## Límites de validación
28 pruebas SQLite/JavaScript superadas. No se ejecutó la compilación completa de Angular ni el typecheck con tipos de Cloudflare en este entorno; verificar en local. No se probaron sesiones reales ni concurrencia multiusuario. Esta entrega no constituye una auditoría de seguridad. Pendientes: administración global de espacios y perfiles, control de revisión optimista, política de acceso global mediante invitación, pruebas E2E y recuperación de respaldo. Los permisos existentes por proyecto siguen aplicando. No requiere servicios adicionales.
