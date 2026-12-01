# FlowBoard v0.12.1
Actualización incremental sobre v0.12.0. No sustituye la configuración local ni las credenciales.

## Cambios
- Guardas transaccionales de permisos y ticket activo en comentarios, subtareas, etiquetas y asignación de épica/sprint.
- Subtareas: comprobación del estado observado por el servidor antes de modificar o eliminar. No es un control de revisión de extremo a extremo del cliente.
- Etiquetas: validación agrupada y revalidación en la transacción.
- Planificación: revalidación de épica/sprint y restricción de sprint cerrado.
- Invitaciones: comprobación de administrador y proyecto activo en el INSERT.
- Migración 0013: índices parciales de tickets activos y dependencia inversa.

## Instalación local
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev

No desplegar todavía. 53 pruebas Node/SQLite superadas. La compilación Angular y el tipado Worker no pudieron ejecutarse por dependencias ausentes. No se ha realizado auditoría integral, medición de rendimiento en D1, limpieza de R2, cuotas, ni concurrencia completa de etiquetas/planificación. La base fue reconstruida de entregas anteriores, no del repositorio local del usuario.
