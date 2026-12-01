# FlowBoard v0.7.0 — GitHub

Actualización incremental sobre v0.6.0. Conservá `wrangler.jsonc`, `.dev.vars`, `package-lock.json` y las migraciones anteriores. Guardá tus cambios en Git antes de extraer el ZIP. Node.js 22.13+ recomendado (las pruebas usan SQLite nativo y type stripping).

## Instalación

```powershell
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev
```

Para habilitar la creación de integraciones en local, agregá `GITHUB_WEBHOOK_MASTER_SECRET` a `.dev.vars` con un valor aleatorio de al menos 32 caracteres. En producción usá un valor diferente. Generá un secreto criptográficamente aleatorio en PowerShell con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guardalo mediante `npx wrangler secret put GITHUB_WEBHOOK_MASTER_SECRET`. No lo subas a Git ni lo compartas. El Worker deriva un secreto diferente por repositorio; si rotás la clave maestra, deberás actualizar todos los webhooks.

Tras validar y respaldar D1 remota, ejecutá `npm run db:remote` y `npm run deploy`. Conservá los secretos Google existentes. No se necesita OAuth de GitHub ni token personal.

## Conectar un repositorio

1. Entrá a un proyecto como administrador y abrí la pestaña GitHub.
2. Vinculá `propietario/repositorio`. Presioná Webhook y copiá la URL y el secreto derivados para ese repositorio.
3. En GitHub, con permisos de administración del repositorio, ingresá a Settings → Webhooks → Add webhook.
4. Usá Payload URL y Secret del panel de FlowBoard, Content type `application/json`, SSL verification habilitada y seleccioná Pushes y Pull requests. Activá el webhook.
5. Revisá Recent deliveries para verificar el ping. En local no se puede recibir una entrega desde Internet sin un mecanismo de exposición deliberado; configurá el webhook con la URL de producción HTTPS.
6. Probá un commit `DIN-12: corregir validación` o un PR con `DIN-12` en el título, descripción o nombre de rama. Debe existir ese ticket en el proyecto. El código real del proyecto reemplaza DIN.
7. En Reglas podés activar transiciones específicas origen → destino cuando se abre un PR no borrador o se fusiona un PR. Por defecto están desactivadas. No se mueven tickets en un estado distinto del origen, ni en columnas de backlog. No se filtra por rama de destino; configurá las reglas solo si ese comportamiento es adecuado para el repositorio.

## Alcance y límites

- Repositorios públicos o privados mediante webhooks administrados manualmente. La integración no da acceso de escritura a GitHub ni crea PR, commits o ramas.
- Se vinculan commits por código en su mensaje y PR por código en título, descripción o rama. La rama se muestra como metadato; no se importan todas las ramas ni el historial previo. Las asociaciones previas permanecen aunque se quite la referencia del texto de un PR.
- Los integrantes del proyecto pueden ver títulos de commits/PR y nombres de ramas, incluso si no tienen acceso al repositorio privado. No se guardan diffs ni el cuerpo del PR. Compartí estos datos solo con proyectos apropiados.
- Las entregas se verifican con HMAC SHA-256 sobre el cuerpo original, y el repositorio esperado. Se deduplican por ID de entrega. Límite: 1 MiB de cuerpo y 20 referencias por evento; las entregas demasiado grandes se rechazan. No hay cola ni reintentos automáticos; revisar Recent deliveries y reenviar cuando corresponda. Los eventos pueden llegar fuera de orden; se evita degradar un PR fusionado y se descartan actualizaciones anteriores según updated_at, pero no hay reconciliación por API.
- Las transiciones de webhook no generan notificaciones ni entradas en el historial de actividad de tickets de versiones anteriores; la actividad GitHub se muestra en su sección propia. No hay filtrado por rama de destino ni automatización al reabrir un PR o marcar un borrador listo para revisión.
- El listado GitHub y el detalle muestran hasta 200 asociaciones recientes por consulta; botón Actualizar. Desvincular elimina las asociaciones y entregas de ese repositorio, no los tickets. Eliminá también el webhook en GitHub.
- Migración 0007 incremental. Versionado desde package.json, ubicación inferior izquierda conservada.

Validación realizada: 25 pruebas Node/SQLite (19 previas + 6 nuevas), incluidas firma HMAC, referencias y SQL real de asociación y transición. Compilación Angular, comprobación de tipos integral, ejecución en Cloudflare y pruebas reales con GitHub pendientes.
