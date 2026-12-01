# FlowBoard v0.4.0
Actualización incremental sobre v0.3.0. Respaldar cambios propios y revisar con Git antes de sobrescribir. No incluye wrangler.jsonc, secretos, package-lock.json ni migraciones antiguas.

- Tablero excluye la columna marcada como backlog; Listado muestra todos los tickets.
- Backlog muestra solo esa columna. La migración marca la primera columna llamada Backlog (sin distinguir mayúsculas) si existe otra columna. Si no hay una columna marcada, un administrador puede configurarla en Configuración > Columnas. Planificar mueve al final de la primera columna de trabajo según el orden configurado; para otro destino usar el editor de ticket.
- Mis tareas consulta los tickets asignados al usuario autenticado en proyectos de los que es miembro, incluyendo finalizados. Abrir un ticket navega al proyecto. Actualizar recarga el listado.
- Filtros de proyecto: texto, responsable, etiqueta, tipo, prioridad y fecha. La fecha anterior a hoy incluye todos los estados porque los estados son personalizables. El drag & drop se desactiva cuando hay filtros para preservar el orden.
- Versión dinámica abajo a la izquierda, sin duplicado en encabezado.

## Local
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev

## Producción
Respaldar D1 antes de migrar. Después de validar local:
npm run db:remote
npm run deploy

Validación realizada: 9 tests SQLite y comprobación sintáctica TS. No se dispone de las dependencias Angular/Workers para compilación completa ni pruebas en navegador. No se ha desplegado.
