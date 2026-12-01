# FlowBoard v0.12.0 — Primera etapa de estabilización

Aplicar sobre v0.11.0. No hay migraciones nuevas, dependencias nuevas ni cambios en wrangler.jsonc. Mantener .dev.vars y package-lock.json. Ejecutar npm install para actualizar el lockfile, npm run check:worker, npm run build, npm test y npm run dev. No desplegar producción todavía.

## Cambios
- JSON: límite de lectura de 160000 bytes y de 40000 unidades UTF-16, incluyendo peticiones sin Content-Length; UTF-8 estricto; tipo application/json exacto.
- Respuestas que atraviesan el Worker: protección contra framing y MIME sniffing, política de referrer y permisos; API sin caché y con CORP same-origin. Se conserva CSP de adjuntos y cookies. Los assets servidos directamente por Cloudflare no atraviesan este wrapper: verificar sus headers antes del lanzamiento.
- Validación de formato de token de sesión antes de consultar D1.
- Gitignore: variantes de credenciales locales y respaldos con nombre flowboard-backup*.sql, SQLite.
- GitHub Actions: validación sin despliegue. Requiere package-lock.json actualizado y versionado. No requiere credenciales de producción.

## Pruebas
50/50 en Node 22.16.0 (SQLite local), incluyendo actualización de las 12 migraciones sobre datos simulados de v0.1.0 y una instalación vacía, integridad y claves foráneas. No equivalen a probar D1 remoto. Angular y tipos Worker no disponibles en el entorno de entrega; npm run build y npm run check:worker no completaron. Verificar en local y CI.

## Puerta de salida hacia staging
1. Usar el código fuente real y lockfile actualizado; CI verde.
2. Crear Worker, D1, bucket R2 y cliente OAuth de staging separados; revisar bindings, URL de callback, secretos y que no apunten a producción. No copiar secretos al repo. No habilitar deploy automático de producción.
3. Aplicar las 12 migraciones en D1 staging y repetir con una copia de prueba representativa y anonimizada. Verificar integridad, recuentos y recuperación de respaldo. No ejecutar db:remote contra producción.
4. Pruebas reales con ADMIN, MEMBER, VIEWER y un usuario sin membresía: intentar lectura y escritura de tickets, adjuntos, búsquedas, invitaciones, notificaciones, configuración, operaciones masivas y GitHub. Probar revocación de acceso durante operaciones. Confirmar que URLs directas no evaden autorización.
5. Dos navegadores: conflicto de edición, movimiento, reintento de creación, operaciones masivas, revocación de sesión, fallos de red y recuperación del borrador. Probar también etiquetas, subtareas y archivado.
6. Adjuntos: límites, formato, descarga, privacidad, R2 no disponible, fallo parcial D1/R2. Confirmar cuotas, limpieza de huérfanos y estrategia de recuperación de archivos; un respaldo D1 no incluye R2.
7. Revisar rendimiento con datos representativos, consultas y polling, navegación móvil, teclado, foco, contraste, lectores de pantalla y encabezados de seguridad del sitio real.
8. No aprobar v1.0.0-rc.1 hasta superar las pruebas críticas. Pendientes de esta entrega: auditoría completa de endpoints, concurrencia de escrituras secundarias, CSP de aplicación, límites de uso por usuario, política de registro por invitación, revisión visual, optimización SQL medida y configuración efectiva de staging.
