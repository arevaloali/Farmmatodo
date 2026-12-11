# Prueba QA — Farmatodo

Responsable de la entrega: Alix Arevalo.

El proyecto contiene la suite de WordCounter, un contador de palabras por consola y los informes de fallas y UX. Está escrito en TypeScript y se ejecuta con Node 24.24.0.

## Ejecutar

```sh
nvm install
nvm use
npm ci
npx playwright install chromium
npm run check
npm run harness -- all
npm run count -- fixtures/text/example.txt
```

En Linux, instalar el navegador con `npx playwright install --with-deps chromium`.

La suite tiene 21 casos: 12 web, 6 de dominio y 3 de integración del CLI. Cada ejecución del arnés guarda sus resultados en `reports/<fecha-UTC>/`. Para revisar Allure, abrir `allure-report/index.html`; el archivo `entregables.html` reúne los informes exploratorios y enlaza sus evidencias.

Otros comandos:

| Comando | Uso |
|---|---|
| `npm run harness -- unit` | Pruebas del contador |
| `npm run harness -- integration` | Lectura de archivos y salida del CLI |
| `npm run harness -- web` | Escenarios Gherkin de WordCounter |
| `npm run test:smoke` | Casos básicos de la web |
| `npm run test:tooling` | Comprobaciones del arnés y del reporte |
| `npm run test:failure-paths` | Aserción fallida, timeout y omisión deliberados |

El último comando valida el tratamiento de errores; sus fallos se provocan a propósito y no se cuentan como defectos del producto. Los controles de soporte tienen 43 pruebas, separadas de los 21 casos funcionales.

## Qué se comprueba

WordCounter se prueba con un contexto nuevo por escenario y con sus opciones predeterminadas. Los resultados esperados están escritos en los escenarios; no los calcula el contador propio. Se cubren texto vacío, espacios, puntuación, tildes, saltos de línea, edición, palabras comunes y orden de frecuencias. Los casos de ranking evitan empates porque la prueba no define cómo debe resolverlos la web.

El CLI lee UTF-8. Agrupa sin distinguir mayúsculas, conserva tildes y separa palabras por espacios, signos y símbolos. Normaliza las palabras a NFC y cuenta los caracteres del texto original como puntos de código Unicode: incluye espacios y tabulaciones, y excluye CR y LF. El desempate usa orden alfabético español.

El ejemplo del enunciado debe producir:

```text
14 words
99 characters
farmatodo: 6
cuida: 3
salud: 2
tu: 2
toda: 1
```

Para n caracteres y u palabras distintas, el recorrido cuesta O(n) y la ordenación O(u log u) comparaciones. Si cada comparación requiere hasta L caracteres, el total es O(n + u log u · L). La memoria es O(n + u), incluido el texto normalizado.

## Resultados y evidencias

Los [informes de la ejecución entregada](informes/README.md) incluyen Allure, matriz de requisitos, hallazgos, evidencias y trazas de terminal. Descarga o clona el repositorio y abre `informes/ejecucion-2026-12-11/LEEME.html` para revisar el paquete en el navegador.

Cada ejecución conserva su resumen y su auditoría en un directorio propio. La página LEEME.html del paquete enlaza los resultados, la matriz de requisitos y las evidencias de esa ejecución.

Los casos muestran entrada, esperado y obtenido. Cuando hay diferencias, se indica el campo y se marca la fila. Los adjuntos HTML y JSON conservan los datos; las capturas y trazas se guardan al fallar. La auditoría compara casos, proyectos, intentos, errores y archivos mediante SHA-256.

Las 9 evidencias exploratorias incluidas conservan su fecha de captura. No son capturas nuevas de cada ejecución funcional. El paquete puede revisarse desde una carpeta extraída, sin depender de rutas del equipo original.

## Entregables

- [Reporte de WordCounter](docs/hallazgo-wordcounter.md).
- [Tres hallazgos UX de Farmatodo](docs/revision-ux-farmatodo.md).
- [Relación con los requisitos del PDF](docs/acceptance.md).
- [Guía del reporte Allure](docs/allure-review-guide.md).
- [Alcance y límites de la entrega](docs/alcance.md).

## Trazas en terminal

La ejecución muestra el inicio de cada caso, los pasos de preparación y prueba, los datos recibidos, el esperado y el obtenido. Cada línea incluye hora UTC, proyecto, caso, intento y trabajador; los pasos y el cierre indican su duración. Los errores conservan el diagnóstico del runner y el paso que falló, incluso si no se llegó a una comparación.

Los niveles se identifican por texto y color: INICIO/RESUMEN en cian, PASO en azul, DATOS en gris, OK en verde, AVISO en amarillo y ERROR en rojo. En una terminal compatible el color es automático; en CI o al redirigir la salida se usa texto plano. `NO_COLOR=1` desactiva el color y `FORCE_COLOR=1` lo fuerza. El archivo `terminal.log` de cada ejecución siempre se guarda sin ANSI y está enlazado desde el reporte.

Los datos se serializan para distinguir espacios y saltos de línea. Las claves de credenciales se ocultan; las vistas mayores de 6000 caracteres se abrevian con aviso. Los adjuntos JSON del caso conservan los datos del ejercicio completos. Las trazas pertenecen al soporte de pruebas: no modifican la salida del CLI ni añaden dependencias al dominio.

## Organización

Los escenarios están en `features/`; sus steps y fixtures, en `tests/`. Las tareas de edición están en `src/application/tasks/`, la interacción con el navegador en `src/infrastructure/ui/` y el algoritmo en `src/domain/text/`. Allure se integra desde soporte, sin dependencias en el dominio. Las [convenciones](docs/conventions.md) describen los límites entre carpetas.

El [repositorio de entrega](https://github.com/arevaloali/Farmmatodo) contiene el proyecto y sus instrucciones de ejecución. La verificación se ejecuta localmente con los comandos descritos en este README.
