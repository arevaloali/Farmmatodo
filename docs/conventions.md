# Convenciones de automatización

Desarrollador: Alix Arevalo.

## Organización

Un archivo feature representa una capacidad de negocio coherente, no un caso individual ni una página técnica. Varios escenarios pueden compartirlo cuando describen esa capacidad. Separar cuando cambian objetivo, vocabulario o precondiciones; no por un número arbitrario de líneas. En este alcance basta `features/wordcounter/text-statistics.feature`.

```text
features/wordcounter/                 Comportamiento y Expected legibles
tests/steps/wordcounter/              Traducción de Gherkin a acciones/aserciones
tests/support/                       Fixtures por escenario
src/application/tasks/               Operaciones reutilizadas del usuario
src/infrastructure/ui/               Selectores, sincronización y aserciones UI
src/domain/text/                     Algoritmo puro sin navegador ni archivos
src/cli/                             Entrada/salida del contador
tests/unit/                          Contratos del dominio
tests/integration/                   Proceso CLI y filesystem
tests/tooling/                       Pruebas adversariales del arnés
tests/control/                       Fallos offline intencionales, separados
reports/<fecha-UTC>/                  Evidencia de una ejecución
```

Las acciones van de steps a tasks y a UI. Las comprobaciones van de steps a aserciones del Page Object para conservar sincronización web-first y selectores centralizados. Las fixtures crean los objetos por escenario sin estado global. Las tareas no contienen Expected ni selectores. El dominio no depende de Playwright; el CLI depende del dominio. La tarea depende del Page Object concreto en este proyecto pequeño; no se presenta como arquitectura hexagonal. Introducir un puerto cuando exista una segunda implementación o una necesidad real de sustitución.

## Gherkin y etiquetas

Idioma español, nombres de escenario con resultado y condición, una acción principal por escenario. Antecedentes solo para abrir el editor en configuración predeterminada. Datos explícitos con tablas para densidad y Doc String para texto multilínea. No se usa Esquema del escenario cuando cada caso verifica una regla distinta. Reemplazo y borrado tienen escenarios separados.

Etiquetas heredadas `@web @wordcounter @regression`; `@smoke` identifica el subconjunto básico. Identificadores únicos `@WC-01` a `@WC-12` permiten trazabilidad; WC-06 conserva reemplazo y WC-07 separa borrado del antiguo caso combinado. `@boundary`, `@unicode`, `@defaults` y `@ranking` seleccionan riesgos concretos. No usar etiquetas de resultado (@passed), fechas o personas. `npm run test:smoke` selecciona smoke; `npm run test:e2e -- --grep @WC-04` selecciona un caso. No duplicar escenarios en specs escritos manualmente ni editar `.features-gen/`.

## Naming y comentarios

Archivos kebab-case; clases e interfaces PascalCase; variables y funciones camelCase. Variables describen intención (`expectedKeywords`, `runDirectory`), métodos usan verbos (`enterText`, `expectCounts`). Identificadores cortos solo para conceptos inequívocos de alcance mínimo. Los IDs de escenarios son estables; sus títulos explican el comportamiento.

Comentarios para contratos públicos, Unicode, decisiones y restricciones no evidentes. Evitar narrar instrucciones, repetir nombres o mantener código comentado. TSDoc para funciones cuyo contrato requiere explicación, no para cada getter o step. TODO solo con trabajo concreto y referencia de seguimiento cuando exista. La autoría se registra en package.json y en el historial de cambios; no es necesario repetir firmas en cada archivo.

## Evidencia y mantenimiento

El arnés genera los tests Gherkin antes de ejecutar la web y detiene la ejecución si falla la generación. Reportes HTML y JSON por corrida conservan estados y errores originales. Un fallo al auditar produce salida no exitosa incluso si el runner terminó bien. La generación y la compilación se informan por separado de las pruebas ejecutadas. Esperados fijos e independientes del contador propio.
