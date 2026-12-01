# FlowBoard v0.10.1 — Adjuntos privados
Actualización incremental sobre v0.10.0. No reemplaza wrangler.jsonc, .dev.vars, package-lock.json ni migraciones previas. El editor sigue siendo Markdown: WYSIWYG queda pendiente.

## Local
Agregar al nivel raíz de wrangler.jsonc (no reemplazar el resto):
```jsonc
"r2_buckets": [
  { "binding": "ATTACHMENTS", "bucket_name": "flowboard-attachments", "remote": false }
]
```
Wrangler local simula R2; no hace falta crear el bucket remoto todavía. El binding es opcional: sin él el resto de la aplicación funciona y el panel indica que no está configurado.

```powershell
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev
```
Abrir un ticket existente, ir a Colaboración / Archivos adjuntos, elegir archivos, arrastrarlos o enfocar la zona y pegar una captura con Ctrl+V. En un ticket nuevo, guardar primero. El pegado no inserta imágenes dentro de la descripción.

## Producción (más adelante)
Activar R2 en Cloudflare, revisar facturación y crear un bucket Standard privado `flowboard-attachments` (`npx wrangler r2 bucket create flowboard-attachments`). No activar r2.dev ni dominio público. Conservar binding ATTACHMENTS; remote:false mantiene desarrollo local aislado. Crear un bucket independiente para staging. Aplicar las migraciones acumuladas y desplegar recién tras validar. No se requieren tokens de acceso R2 adicionales.

## Límites y seguridad
- 5 MiB por archivo, 10 registros por ticket (incluidos pendientes/eliminando).
- PNG, JPEG, WebP, GIF, PDF y texto UTF-8; detección básica de firma y contraste con MIME declarado. No equivale a análisis antivirus ni validación estructural completa. SVG y HTML no se ofrecen como formatos ejecutables; texto se descarga como archivo.
- Acceso por sesión y pertenencia al proyecto. Lectores pueden consultar; integrantes pueden subir; autor o administrador puede eliminar. Proyecto archivado: lectura; ticket archivado/papelera: adjuntos ocultos hasta restaurar.
- Solo imágenes raster pueden solicitarse inline, con nosniff, CSP y caché privada no-store; PDF/TXT se descargan. Los objetos usan identificadores aleatorios, no nombres de archivo.
- D1 reserva cupo antes de escribir R2 y vuelve a validar permisos antes de publicar. D1/R2 no comparten transacción: se intenta compensar los fallos; una interrupción abrupta puede dejar registros PENDING u objetos huérfanos. No hay limpieza automática aún. Los borrados DELETING pueden reintentarse desde el panel. El borrado de un adjunto es definitivo; archivar/eliminar lógicamente un ticket conserva sus adjuntos.
- No hay cuota global de almacenamiento por espacio, escaneo antimalware, idempotencia de carga, ni respaldo automático de objetos. Antes de uso generalizado, definir cuotas y procedimiento de reconciliación y respaldo R2 además de D1. No borrar registros PENDING manualmente sin comprobar que no hay una carga en curso.

## Validación
40 pruebas Node/SQLite superadas (36 previas + 4 nuevas). 40 archivos TS con sintaxis verificada por transpileModule. Pendiente compilación Angular, chequeo de tipos Worker, pruebas reales de API/R2 y pruebas de navegador. Base reconstruida de los ZIP previos, no del repositorio local actualizado. Probar con dos usuarios, incluido un lector y uno externo, y comprobar archivos grandes, tipos no permitidos, revocación y restauración de tickets.
