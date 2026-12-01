# FlowBoard 0.11.0
Aplicar sobre 0.10.1. Guardar cambios propios en Git y copiar únicamente los archivos incluidos. No reemplaza configuración ni credenciales.

Ejecutar `npm install`, `npm run check:worker`, `npm run build`, `npm test`, `npm run db:local` y `npm run dev`. No desplegar todavía.

- Dependencias dentro del proyecto, sin ciclos; bloqueos informativos calculados desde la columna de finalización. Si no está configurada, las dependencias se consideran pendientes. Un bloqueador en papelera sigue bloqueando hasta restaurarlo o quitar la relación. No impide cambiar el estado manualmente.
- Seguir/dejar de seguir tickets activos desde el detalle (administradores e integrantes). Avisos de comentarios y cambios de estado que usan el mecanismo normal de notificaciones; no incluye webhooks GitHub.
- Estimación opcional en puntos enteros 0–1000, guardada con las propiedades del ticket.
- Listado y Backlog: exportación CSV de resultados visibles y operaciones masivas de prioridad, responsable o estado (hasta 10 tickets por operación; confirmación y control de revisión). Sin eliminación masiva.
- Favoritos por usuario en el navegador, no sincronizados.
- Migración 0012 incremental, conserva datos. Se requiere migrar antes de arrancar la versión.
- Validación: 45 pruebas Node/SQLite, comprobación sintáctica TS. No se ejecutó build Angular ni validación completa de tipos Worker ni pruebas en navegador. Reconstruido desde ZIP anteriores; revisar diferencias con modificaciones locales.
