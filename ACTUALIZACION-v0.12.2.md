# FlowBoard v0.12.2
Actualización incremental desde v0.12.1. No requiere migraciones ni dependencias nuevas.

- Foco automático y navegación Tab contenida en los diálogos mediante Angular CDK; confirmaciones con foco inicial en Cancelar.
- Enlace para saltar al contenido, estados accesibles y nombres de controles.
- Validación de formularios de proyecto y ticket antes de enviar.
- Ocultación de acciones principales de escritura en proyectos archivados: creación, edición, movimiento, configuración y operaciones masivas. La administración sigue accesible para restaurar. No sustituye validaciones de la API.
- Skeletons del tablero y Mis tareas, con respeto por movimiento reducido; ajustes responsive del encabezado, diálogos y acciones.
- Se mantiene la barra estable de filtros, la versión dinámica y la configuración local.

## Instalación local
Descomprimir sobre v0.12.1. Ejecutar npm install, npm run check:worker, npm run build, npm test y npm run dev. No desplegar aún.

## Verificaciones
53 pruebas existentes superadas; 43 archivos TS analizados sin errores de sintaxis. No se pudo compilar Angular (ng ausente) ni verificar tipos Worker (workers-types ausente). No se ejecutaron pruebas de navegador ni de accesibilidad asistida. Comprobar Tab, Shift+Tab, Escape, foco al cerrar diálogos, confirmación sobre otro diálogo, formularios inválidos, solo lectura, tema oscuro, anchos 320/375/768 px y barra de filtros. La revisión de permisos, rendimiento y R2 pendiente de versiones anteriores no se considera cerrada.
