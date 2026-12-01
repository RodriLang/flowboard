# FlowBoard v0.9.1 — Concurrencia y confiabilidad

Aplicar sobre v0.9.0. Mantener wrangler.jsonc, .dev.vars, package-lock.json y migraciones anteriores. No desplegar todavía: se acordó seguir en local.

## Cambios
- Revisión numérica de tickets; trigger para cambios de propiedades, posición, archivado y restauración, incluyendo movimientos de GitHub.
- Edición y movimiento validan revisión y permisos en el mismo lote D1 que registra actividad/notificaciones; si falla la condición, el lote se revierte. No hay combinación automática de cambios. Los conflictos del editor conservan el borrador, permiten copiarlo y cargar la versión actual de forma explícita.
- Creación idempotente durante la vida del formulario: UUID generado al abrir el formulario, reutilizado al reintentar. Numeración e inserción en un mismo lote. No cubre reintentos tras cerrar/recargar la página.
- Mensajes de conexión y sesión vencida; actualización del tablero al volver a la pestaña; cierre de todas las sesiones del usuario con confirmación. La sesión expirada no se renueva automáticamente. No se guardan borradores en almacenamiento persistente.
- Versión dinámica en la ubicación existente.

## Validación local
```powershell
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev
```

Prueba manual con dos usuarios del mismo proyecto: abrir el mismo ticket en ambos, guardar uno, intentar guardar el otro (409, sin actividad espuria), copiar borrador y recargar; mover ticket obsoleto; simular desconexión; cerrar todas las sesiones y verificar que otra sesión del mismo usuario quede invalidada. Comprobar que otro usuario sigue autenticado. Probar reintento del mismo POST con request_id idéntico.

## Límites
34 pruebas SQLite pasan en Node 22.16.0; revisión sintáctica TypeScript, no compilación Angular ni comprobación completa de tipos o ejecución de Workers/D1. El control de revisión se limita a propiedades y movimientos de tickets; etiquetas, comentarios, subtareas, planificación, archivo y papelera no tienen control optimista propio. La revocación no cancela peticiones ya en curso. No se ha realizado auditoría completa de permisos ni política de registro cerrado. Los cambios del API de tickets requieren actualizar frontend y Worker juntos. No usar el ZIP como sustituto de un respaldo. Base reconstruida a partir de entregas previas, no del repositorio local real.
