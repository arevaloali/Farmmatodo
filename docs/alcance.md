# Alcance de la entrega

Desarrollo: Alix Arevalo.

El proyecto contiene 21 casos funcionales: 6 del dominio, 3 del CLI y 12 de WordCounter con Chromium. Los 43 controles de soporte validan reportes, arquitectura, evidencias, presentación y trazas en terminal. Los tres controles offline provocan una aserción fallida, un timeout y una omisión; no son defectos del producto.

Los hallazgos exploratorios corresponden al 11 de diciembre de 2026. Incluyen vista, reproducción, evidencia, severidad, prioridad y criterios propuestos para una futura corrección. No se implementaron cambios en los sitios evaluados, ni se comprobó el comportamiento móvil o con lector de pantalla.

La validación local y la remota son resultados distintos. Los comandos del README reproducen la ejecución local. El resultado remoto, el commit y sus artefactos se consultan en Actions. No se atribuye una revisión humana independiente ni se presenta una autoevaluación como certificación.

Los reportes, trazas de Playwright, logs y carpetas generadas no se versionan. GitHub Actions los conserva como artefactos de la ejecución durante 14 días. El repositorio contiene únicamente código, configuración, instrucciones y evidencias necesarias para los informes de la prueba.
