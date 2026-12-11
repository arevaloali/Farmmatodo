# Revisión UX — Farmatodo Colombia

Las clasificaciones siguientes son propuestas de esta entrega. Severidad describe el impacto observado; prioridad indica el orden recomendado de atención: P1 en la próxima corrección y P2 en una revisión planificada. No son compromisos acordados con Farmatodo.

La revisión partió del selector de país de https://www.farmatodo.com/ y continuó en https://www.farmatodo.com.co/, con Bogotá como ubicación predeterminada.

Se utilizó Chromium de escritorio el 11 de diciembre de 2026. La primera inspección tuvo un viewport de 2240 × 1007; la comprobación posterior, 1440 × 900. No se inició sesión ni se hicieron compras. La [captura inicial](evidence/farmatodo-desktop.png) muestra el estado de la página.

## UX-01 — El carrito recibe foco, pero Enter no lo abre

Vista: encabezado de inicio, desktop.

Severidad alta: bloquea la apertura del carrito con Enter en el recorrido observado. Prioridad P1 (próxima corrección): afecta una acción principal para usuarios de teclado.

Para reproducirlo, abrir el inicio y avanzar con Tab hasta el carrito. Pulsar Enter y comprobar si abre la vista del carrito. Comparar después con un clic sobre el mismo control.

Con un contexto limpio, el carrito recibió foco mediante Tab, pero Enter no navegó a `/carrito` dentro de cinco segundos. En la inspección inicial, el clic sí abrió esa ruta. El control es un `div` con `tabindex="0"` y `routerlink`, sin rol de enlace.

Se puede llegar al control con teclado, pero no completar la acción observada con ratón. Se recomienda un enlace nativo con destino al carrito, nombre accesible y foco visible.

Evidencias: [estructura del control](evidence/cart-dom.json), [registro](evidence/explorations/2026-12-11T05-31-12-069Z/observations.json), [captura](evidence/explorations/2026-12-11T05-31-12-069Z/cart-keyboard.png). La primera inspección usó foco programático; la segunda comprobó la navegación con Tab.

### Criterios de aceptación de UX-01

1. El carrito recibe foco en el orden de Tab y muestra el foco visible.
2. Enter abre `/carrito` con el mismo resultado que el clic, dentro de cinco segundos en el entorno de comprobación.
3. El control expone un rol de enlace y un nombre accesible que identifica el carrito.

Estado de la corrección: no implementada ni validada; criterios propuestos.

## UX-02 — Los botones de acceso social no indican el proveedor

Vista: tarjeta «Inicia sesión» del inicio, desktop.

Severidad media: el nombre accesible no permite distinguir los proveedores. Prioridad P2 (planificada): corregir junto con las etiquetas de acceso; no se evaluó la autenticación.

Abrir el inicio sin sesión y revisar los botones de acceso social en el árbol de accesibilidad. Los elementos `#big-card-login-google` y `#big-card-login-apple` se exponen como botones sin nombre. Usan iconos CSS y un título vacío, sin etiquetas alternativas.

Una persona que recorra los controles por su nombre no puede distinguir las dos opciones. La recomendación es usar «Continuar con Google» y «Continuar con Apple», preferiblemente también como texto visible.

El [registro de los controles](evidence/controls-dom.json) conserva el HTML observado. No se inició una autenticación para esta comprobación.

### Criterios de aceptación de UX-02

1. Los dos controles exponen nombres distintos: «Continuar con Google» y «Continuar con Apple».
2. Los nombres están disponibles en el árbol de accesibilidad, aunque no se carguen los iconos.
3. Ambos controles reciben foco mediante Tab y mantienen visible el indicador de foco.

Estado de la corrección: no implementada ni validada; criterios propuestos. La autenticación completa queda fuera de esta comprobación.

## UX-03 — Los controles de producto se anuncian como «detail»

Vista: tarjetas de ofertas del inicio, desktop.

Severidad media: el nombre del control no comunica producto ni acción. Prioridad P2 (planificada): corregir al revisar las tarjetas; no se comprobó la compra.

Localizar las tarjetas de Alka-Seltzer y Gel Lactovit y revisar los controles de suma. Los botones `#add-product-button-1035471` y `#add-product-button-1050639` toman su nombre de una imagen con `alt="detail"`. Ese nombre no identifica el producto ni explica la acción.

Al recorrer una lista de botones, esos controles resultan indistinguibles. La etiqueta debería indicar la acción real y el producto; por ejemplo, «Agregar [producto]», si esa es la acción definida por diseño. El icono puede quedar como elemento decorativo.

Evidencia: [registro de los controles](evidence/controls-dom.json). No se añadieron productos ni se comprobó la acción posterior.

### Criterios de aceptación de UX-03

1. Cada control expone un nombre con la acción definida por diseño y el producto correspondiente.
2. Los controles de productos distintos tienen nombres distinguibles; el icono decorativo no aporta «detail» como nombre.
3. La acción se puede activar mediante teclado y ratón con el mismo resultado definido por diseño.

Estado de la corrección: no implementada ni validada; criterios propuestos. La acción exacta debe confirmarse con producto antes de aprobarla.

## Recorrido adicional

La [exploración registrada](evidence/explorations/2026-12-11T05-31-12-069Z/observations.json) también cubrió búsqueda sin resultados, búsqueda de lactovit y apertura del detalle desde una tarjeta. Se comprobó el título y el botón «Agregar producto». Las capturas y el registro de ese recorrido se incluyen en la entrega.

Estos hallazgos describen problemas de accesibilidad observados en desktop. No sustituyen una evaluación con lector de pantalla o con un dispositivo móvil.
