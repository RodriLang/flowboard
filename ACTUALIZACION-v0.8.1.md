# FlowBoard v0.8.1

Actualización incremental sobre v0.8.0. Guardar cambios locales en Git antes de extraer.

- Barra de filtros de ancho completo con grid y distribución estable. Filtros permanece en la primera fila incluso en pantallas estrechas; el indicador y Limpiar filtros reservan espacio.
- Se excluye al usuario autenticado de los demás responsables (Mis tareas sigue disponible).
- Engranaje de configuración; un único botón de creación por columna en su encabezado.
- Drag & drop entre columnas con filtros: coloca el ticket al final del estado de destino, sin alterar el orden de tickets ocultos. Reordenamiento dentro del mismo estado solo sin filtros. Conserva los permisos y bloqueo durante guardado.
- Versión dinámica v0.8.1 en la ubicación existente.

Sin migraciones ni cambios en API, dependencias o configuración de infraestructura. Ejecutar npm install, npm run check:worker, npm run build, npm test y npm run dev. Validar con y sin filtros, en escritorio y móvil, y probar movimientos con tickets ocultos. Luego npm run deploy.

25 pruebas existentes superadas; compilación Angular y pruebas visuales/drag & drop reales pendientes. Base reconstruida a partir de las entregas anteriores, no del repositorio local actualizado.
