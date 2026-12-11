# Cómo revisar el reporte

Ejecutar `npm run harness -- all` y abrir `LEEME.html` en la carpeta de la ejecución. En CI, descargar y extraer el artefacto `qa-reports` desde Actions.

1. Revisar los totales en Allure y su correspondencia con results.json y allure-audit.json.
2. Abrir la matriz de requisitos. Sus enlaces llevan a la entrada, esperado y obtenido de cada caso.
3. Revisar los cuatro hallazgos, sus evidencias y los criterios propuestos. Esos criterios no equivalen a correcciones aprobadas.
4. Consultar terminal.log para seguir los pasos y los datos; el archivo no contiene códigos de color.
5. Ejecutar `npm run test:failure-paths` para inspeccionar errores deliberados, capturas y trazas, separados de la suite funcional.

El manifiesto de evidencias permite comprobar la integridad de las capturas y registros incluidos. Las trazas generadas durante una ejecución se abren con Playwright Trace Viewer.
