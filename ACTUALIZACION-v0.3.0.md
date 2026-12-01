# FlowBoard v0.3.0
Aplicar sobre v0.2.1. Guardar primero los cambios locales con Git. El ZIP no incluye wrangler.jsonc, credenciales, package-lock ni migraciones previas. Comparar package.json y archivos modificados antes de reemplazar si existen cambios propios.

1. Extraer sobre la raíz del proyecto.
2. npm install
3. npm run check:worker
4. npm run build
5. npm test
6. npm run db:local
7. npm run dev
8. Tras validar y respaldar producción: npm run db:remote y npm run deploy.

Configuración del proyecto (administradores): columnas, etiquetas, integrantes, invitaciones. Solo eliminar columnas vacías, conservar al menos una. Para quitar integrantes, reasignar sus tickets primero; no se permite modificar la propia membresía. Etiquetas desde el detalle de un ticket existente; guardar primero un ticket nuevo. Las etiquetas se guardan inmediatamente. Los cambios de roles y estados se validan en la API. Versionado dinámico en el pie del menú lateral, no en la barra superior.

Validación realizada: pruebas SQLite y sintaxis TypeScript. Compilación Angular, tipos completos de Worker, navegador y despliegue pendientes. Base reconstruida a partir de las tres entregas previas, no de tu repositorio actual.
