# FlowBoard v0.6.0 — Planificación y métricas

Actualización incremental sobre las entregas hasta v0.5.0. No reemplaza wrangler.jsonc, .dev.vars, package-lock.json ni las migraciones previas. Sin dependencias adicionales.

## Uso
- En cada proyecto, abrir **Planificación**. Resumen muestra total, backlog, finalizados, vencidos sin finalizar y distribución por columna.
- El administrador puede cambiar la columna que representa trabajo finalizado. En proyectos existentes se reconoce automáticamente `Finalizado` solo si hay una coincidencia única fuera del backlog. En proyectos nuevos se configura la columna final inicial. Renombrar una columna no modifica su significado; convertirla en backlog o eliminarla limpia la configuración.
- En Épicas, crear/editar agrupaciones por objetivo; en Sprints, crear períodos con fechas, iniciar y cerrar. Solo puede existir un sprint activo por proyecto. No hay obligación de usar sprints.
- En Tickets, buscar, filtrar por épica/sprint, abrir el detalle o asignar un ticket a una épica y/o un sprint. No se modifica su estado Kanban. Un ticket puede tener una épica y un sprint como máximo. Los integrantes pueden asignar; los administradores administran grupos y configuración; lectores solo consultan.
- Solo se eliminan grupos vacíos y sprints planificados vacíos. Cerrar un sprint no finaliza ni mueve tickets. Para arrastrar trabajo pendiente a otro sprint, reasignarlo manualmente. No se permite asignar nuevos tickets a un sprint cerrado. No hay snapshots históricos: las métricas muestran el estado y asociaciones actuales, incluso para sprints cerrados. No hay estimaciones de esfuerzo ni gráficos de velocidad.
- La versión sigue generándose a partir de package.json y permanece al pie del menú lateral.

## Actualización local
Guardar cambios propios en Git antes de copiar los archivos y revisar el diff. Requiere Node 22 con node:sqlite para las pruebas.

```powershell
npm install
npm run check:worker
npm run build
npm test
npm run db:local
npm run dev
```

## Producción
Verificar el funcionamiento local y respaldar la base D1 antes de migrar. Aplicar la migración 0006 antes de desplegar el Worker actualizado.

```powershell
npm run db:remote
npm run deploy
```

## Pruebas manuales sugeridas
1. Ingresar como administrador y abrir Planificación. Verificar que los tickets existentes y sus estados no cambien.
2. Crear una épica y dos sprints. Asociar un ticket a ambos tipos de agrupación. Cambiar el estado del ticket y comprobar el progreso.
3. Iniciar el primer sprint y verificar que no se pueda iniciar el segundo hasta cerrar el primero.
4. Quitar la épica de un ticket y verificar que conserva su sprint. Reasignar un ticket pendiente a otro sprint.
5. Cambiar el nombre de la columna finalizada y verificar las métricas. Probar un proyecto sin columna final definida.
6. Probar como integrante, lector y usuario ajeno al proyecto. Verificar las restricciones de API e interfaz, y la vista móvil y oscura.

Validación en la entrega: 19 pruebas SQLite superadas y análisis sintáctico de 26 archivos TypeScript. La compilación Angular completa, comprobación de tipos del Worker y pruebas en navegador/Cloudflare requieren las dependencias y el entorno del usuario; no se certifican en esta entrega. Base reconstruida de los ZIP previos, no del repositorio local actualizado.
