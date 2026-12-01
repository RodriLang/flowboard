# FlowBoard v0.8.0 — UX/UI

Actualización incremental sobre v0.7.0. Guardar cambios locales en Git antes de extraer. No contiene configuración de infraestructura, credenciales, migraciones ni cambios de API.

- Navegación principal más compacta, menú móvil con fondo pulsable y cierre por Escape, indicación accesible del proyecto activo.
- Pestañas de proyecto en una fila desplazable; filtros secundarios plegables con indicación de filtros activos y limpieza conservada.
- Tarjetas compactas, mejoras de contraste oscuro y espaciado, encabezados persistentes, panel de ticket más amplio, acceso rápido a detalles y colaboración, campos agrupados.
- Plantilla principal separada del TypeScript y refinamientos de estilo en módulo Sass independiente.
- Versión generada desde package.json y conservada en el pie lateral.

## Instalación
`npm install`, `npm run build`, `npm run check:worker`, `npm test`, `npm run dev`. Validar las vistas a 360, 390, 768 y 1440 px, ambos temas, navegación, filtros plegados, drag & drop, edición, comentarios y notificaciones. Luego `npm run deploy`. No hay migración nueva.

## Validación y límites
Base reconstruida de las entregas anteriores, no del repositorio vivo. 25/25 pruebas existentes superadas con Node 22.16; 30 archivos TypeScript sin diagnósticos sintácticos. No fue posible compilar Angular porque no están instaladas sus dependencias (ng no encontrado). No se comprobó el tipado completo, plantillas Angular ni el aspecto en navegador. No se incorporó librería de iconos ni cambios de comportamiento de negocio; quedan pendientes auditoría de accesibilidad integral y pruebas visuales.
