# FlowBoard 0.10.0 — Productividad (primera parte)
Aplicar sobre 0.9.1. Guardar cambios locales en Git antes de reemplazar archivos. No incluye configuración Wrangler, credenciales ni lockfile.

- Búsqueda global con Ctrl/Cmd+K, por código, título o descripción, limitada a proyectos accesibles y tickets activos. Hasta 50 resultados; SQLite lower no garantiza equivalencia Unicode de mayúsculas o acentos.
- Duplicar abre un nuevo borrador a partir del formulario actual; copia título (con prefijo), descripción, tipo, prioridad y estado; no copia responsable, vencimiento, comentarios, subtareas, etiquetas, planificación ni GitHub. Confirmar con Guardar ticket. Usa la creación idempotente existente.
- Plantillas por tipo con defaults y personalización por administrador de proyecto desde el formulario de nuevo ticket. Insertar agrega texto al final sin reemplazar la descripción.
- Barra de formato Markdown (no es editor WYSIWYG).
- Guardar y recuperar filtros explícitamente por usuario y proyecto en este navegador, sin sincronización entre dispositivos. No guarda el texto de búsqueda.
- Versión dinámica abajo a la izquierda.

## Local
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev

No desplegar todavía. Migración 0010 incremental. Pruebas Node/SQLite: 36 pasaron; análisis sintáctico TypeScript: 37 archivos, sin errores. No se pudo comprobar compilación Angular, tipado completo ni navegador porque no están instaladas las dependencias. Base reconstruida de los ZIP previos, no del repositorio local.

## Pendientes
Adjuntos privados R2 y pegado de capturas, editor enriquecido real, pruebas multiusuario, y auditoría integral. No hay integración R2 incluida en esta entrega. Validar búsqueda como dos usuarios con distintos proyectos, plantillas con roles lector/integrante/admin, duplicación con reintentos, y filtros en móvil.
