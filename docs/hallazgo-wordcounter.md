# WC-EXP-01 — El editor pierde su referencia visible al escribir

Oportunidad de mejora de accesibilidad.

Severidad media: se pierde la referencia visible del campo, aunque escribir y contar sigue siendo posible. Prioridad P2 (planificada): corregir al revisar la accesibilidad del editor. Es una clasificación propuesta para esta entrega, no una prioridad acordada con el producto.

Sitio: https://wordcounter.net/. Observación del 11 de diciembre de 2026, Chromium de escritorio, sin sesión y con las opciones predeterminadas.

## Cómo comprobarlo

1. Abrir WordCounter y localizar el editor central.
2. Escribir un texto.
3. Revisar la identificación del campo y las etiquetas del textarea `#box`.

El editor muestra una instrucción dentro del campo mientras está vacío. Al escribir, esa instrucción desaparece. El elemento no tiene un `label` asociado, `aria-label` ni `aria-labelledby`.

La [inspección del editor](evidence/wordcounter-editor.json) conserva los atributos observados. Algunas tecnologías de apoyo pueden usar el placeholder como nombre de respaldo; esta revisión no incluyó una prueba con lector de pantalla.

## Cambio propuesto

Añadir la etiqueta visible «Texto para analizar», asociada mediante `for="box"`, y mantener la instrucción actual como ayuda. Así se puede identificar el campo incluso cuando contiene texto.

## Criterios de aceptación de la mejora

1. Con el editor vacío y con contenido, permanece visible «Texto para analizar».
2. La etiqueta está asociada al textarea `#box` y permite identificarlo en el árbol de accesibilidad.
3. Al escribir y borrar texto, se conservan el foco, el conteo y la etiqueta visible.

Estos criterios quedan pendientes de validar después de una corrección. La revisión actual no demuestra su cumplimiento.

Para comprobar la corrección, escribir y borrar contenido: la etiqueta debe permanecer visible y asociada al campo. Este hallazgo no afecta al resultado de los casos automatizados de conteo.
