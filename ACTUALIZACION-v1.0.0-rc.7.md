# FlowBoard v1.0.0-rc.7 — cierre de permisos administrativos y piloto
Aplicar sobre rc.6. No agrega dependencias ni migraciones. No reemplaza Wrangler, secretos ni workflows. Versionado generado desde package.json.

## Cambios
- Configuración de columnas, etiquetas y miembros: comprobación de rol ADMIN, cuenta habilitada y proyecto activo dentro del mismo batch D1 que escribe. Se comprueban posiciones anteriores al intercambiar columnas, existencia de columna y cantidad de columnas para backlog, y duplicados de etiquetas. Cambios de membresía sin filas afectadas devuelven conflicto.
- Planificación: protección equivalente para épicas, sprints y columna de finalización. Si otro sprint se activa antes de la escritura, se devuelve conflicto. La asignación de épicas/sprints a tickets conserva el permiso MEMBER existente.
- GitHub: alta, edición y baja de repositorios protegidas por batch; las columnas de las reglas se revalidan al escribir. Los movimientos automáticos comprueban que la regla de origen y destino siga vigente. No se cambia el comportamiento de registro histórico de eventos.
- Los conflictos de permisos o estado detectados dentro de un batch devuelven HTTP 409. No se cambia la autorización de lectura ni se concede acceso a proyectos por ser SUPER_ADMIN.

## Instalación y validación
`npm install`, `npm run validate`, `npm run dev`, y en otra terminal `npm run smoke`. Si venís de rc.6 con 0016 aplicada no hay migraciones nuevas. Confirmar `npm run staging:check`, `npm run staging:db:list`, y solo si existen migraciones pendientes aplicar `npm run staging:db:apply`; luego `npm run staging:deploy` y `npm run smoke -- https://flowboard-staging.rodrilangdev.workers.dev`. No ejecutar deploy de producción.

## Piloto (usar exclusivamente datos de prueba)
1. Crear proyectos A y B; cuenta A administradora, B integrante de A, C lectora de A y no miembro de B. Verificar que SUPER_ADMIN sin membresía tampoco accede al contenido privado. Comprobar HTTP 403/404 en API de escritura/lectura ajena, no solo botones ocultos.
2. Probar crear, renombrar, ordenar y eliminar columnas vacías, backlog, etiquetas y miembros. Confirmar que un lector no modifica nada; cambiar rol con otra sesión abierta y verificar que nuevas escrituras se rechazan. No compartir cookies ni tokens.
3. Crear épicas y sprints, asignar tickets como MEMBER, activar un sprint desde dos sesiones, verificar que solo uno queda activo. Archivar proyecto y comprobar rechazo de escrituras.
4. Configurar reglas GitHub con repositorio de prueba y secreto independiente de staging; verificar firmas, duplicados, cambios de reglas, movimientos y que no se afecten tickets ajenos.
5. Probar invitaciones abiertas/restringidas, cambio de cuenta, revocación de sesiones, deshabilitación y reactivación. Verificar cuotas de R2, carga/descarga/borrado y diagnóstico de integridad en ambos sentidos.
6. Editar y mover tickets desde dos sesiones. Comprobar conflictos, recuperación de interfaz, notificaciones, móvil y modo oscuro. Registrar fecha, versión, rol, acción, resultado esperado/real y evidencia redactada.
7. Revisar GitHub Actions y auditorías npm, ensayar restauración en recursos aislados conforme al procedimiento rc.5; verificar contenido por SHA-256 y recuentos. No copiar datos sobre producción ni activar webhooks o cron durante recuperación.

## Validación de la entrega y límites
82 pruebas pasan en Node 22.16.0 con TypeScript 5.8.3 disponible en el entorno. Nueve pruebas nuevas ejecutan los handlers reales de configuración, planificación y GitHub con adaptador SQLite que simula D1 batch y cambios entre autorización y escritura. La prueba de SQL de webhook también verifica reglas desactualizadas. No son pruebas contra Cloudflare remoto. El proyecto tiene TypeScript 5.9.x en su lock: ejecutar validate con dependencias reales. No se realizó build Angular, typecheck completo, CI, despliegue ni restauración. El diagnóstico R2 sigue siendo no destructivo. No se certifica una auditoría integral ni una preparación definitiva para producción. Antes de lanzar, completar piloto, ensayo de recuperación, revisión de endpoints restantes y pruebas concurrentes remotas.
