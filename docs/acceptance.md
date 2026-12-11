# Matriz de aceptación

Fuente: prueba QA Farmatodo v2 suministrada por la persona usuaria. Autor de la implementación: Alix Arevalo.

| Requisito | Implementación y evidencia | Estado |
|---|---|---|
| Palabras y caracteres en WordCounter | WC-01 a WC-12, constantes independientes del dominio | Verificado |
| Top tres y repeticiones | Tablas Gherkin y aserciones por posición/palabra/frecuencia | Verificado |
| Configuración web predeterminada | Contexto nuevo por escenario, sin tocar opciones | Verificado |
| Reporte con ejecutados, aprobados, fallidos y errores | Playwright HTML/JSON, Allure y auditoría | Verificado |
| Supuestos e instrucciones | README y convenciones | Documentado |
| Hallazgo WordCounter | docs/hallazgo-wordcounter.md y DOM observado | Documentado |
| Tres problemas UX de Farmatodo, pasos y vista | docs/revision-ux-farmatodo.md; evidencia desktop | Documentado |
| Lectura de archivo y algoritmo propio | src/cli y src/domain/text | Verificado |
| Conteo, espacios y exclusión CR/LF | WF-01, WF-02 y WF-05 | Verificado |
| Histograma textual descendente y desempate alfabético | WF-01 y WF-04; salida igual al ejemplo | Verificado |
| Complejidad | README, considerando longitud de comparación | Documentado |
| Repositorio GitHub y enlace compartido | [Repositorio de entrega](https://github.com/arevaloali/Farmmatodo) | Enlace de entrega |

## Verificación

La suite tiene 21 casos y los controles de soporte tienen 43 pruebas. El reporte de cada ejecución conserva sus propios resultados, ambiente y auditoría.

La exploración cubrió búsqueda sin resultados, listado, detalle de producto y acceso al carrito. Los informes distinguen lo observado de las recomendaciones y especifican la vista utilizada. Las capturas, registros DOM y trazas se incluyen en el paquete.

## Límites de la entrega

Las pruebas se ejecutaron localmente con Chromium y Node 24.24.0. También se comprobó la reproducción desde una instalación limpia. La verificación documentada corresponde a una ejecución local reproducible con los comandos del README.

Las evidencias exploratorias corresponden a las fechas que indican sus documentos. Los sitios pueden cambiar después de la captura. El alcance de la validación está descrito en [alcance.md](alcance.md).
