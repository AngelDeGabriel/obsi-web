# OBSI — sitio estático

Página de OBSI (software a la medida, Veracruz). HTML + CSS + JS sin frameworks ni librerías.
Contenido: solo lo de `docs/mapa-nueva-pagina-obsi.md`. No inventar cifras, testimonios ni resultados;
lo que falte va en `<p class="pendiente">Pendiente: …</p>`. Pantallas de Gaya siempre dicen "datos de ejemplo".
Probar siempre con servidor local (`python3 -m http.server`), nunca con file://.

## Marca
- Colores (`:root` en `css/estilos.css`): --noche #071228 · --fosa #0B1D3F · --zafiro #0D356F · --cobalto #195C95
  · --cristal #3380BA · --destello #80CDF0 (acento) · --hielo #EAF3FA (bandas claras) · --tinta #E6EFF8 · --niebla #9BB0CC.
- Verde #25D366 solo en el icono de WhatsApp.
- Pantallas de Gaya: #1E6B47, #155C3A, #2B2118, #F7F2E6, #E4D7BC, #C9A227; estados B verde, D amarillo, E rojo #B5452F.
- Fuentes locales en `assets/fonts` (woff2, subconjunto latino): Sora (títulos), Instrument Sans (texto),
  Caveat (solo la hoja escrita a mano del hero).
- Acción principal: WhatsApp `https://wa.me/527821663819?text=…`, texto prellenado distinto por botón.

## Movimiento
- Una sola curva: `--ease: cubic-bezier(.22,1,.36,1)`. Duraciones: `--t-corta` 200ms, `--t-media` 500ms, `--t-larga` 800ms.
  Toda animación usa estos tokens. Solo `transform` y `opacity` salvo excepción anotada.
- `prefers-reduced-motion`: sin movimiento, solo fundidos de 200 ms, todo visible en su estado final.
- Nada de `:hover` en táctil (`@media (hover:hover) and (pointer:fine)`; en táctil, `:active`).

## Estructura de animaciones
- Cada animación = `js/animaciones/<nombre>.js` (exporta `iniciar(elementos)`) + `css/animaciones/<nombre>.css`.
- Se activa con `data-anim="<nombre>"` en el HTML (varias: `data-anim="a b"`) y un `<link>` a su CSS en el `<head>`.
- `js/main.js` no se toca: encuentra los `data-anim` e importa cada módulo.
- El CSS de una animación se escribe siempre bajo `[data-anim~="<nombre>"]`, así sin el atributo
  el contenido queda en su estado final.
- Utilidades en `js/animaciones/util.js`: `reducedMotion`, `esTactil`, `esCelular`, `modoLite`, `alAparecer(el, fn)`,
  `enCadaCuadro(fn)` (bucle único de rAF), `alHacerScroll(fn)` (listener único), `trasPrimerPintado`,
  `preparar` (will-change solo mientras anima), `contar` (count-up).
- Prohibido: listeners de scroll propios, rAF propios, `will-change` permanente, `backdrop-filter`.
- Demos aisladas en `demos/<nombre>.html` (usan `css/estilos.css` y el módulo real). `--lentitud` (1, 2, 4)
  multiplica los tiempos de una animación para revisarla en cámara lenta; en el sitio no se define.

## Git
- Un commit por animación. Probarla sola antes de integrarla.
- Cada animación en su rama `anim/<nombre>`, una a la vez. Al terminar: explicar cómo probarla y detenerse.
  Si se aprueba: unir a `main` y borrar la rama. Si se descarta: borrar la rama sin tocar `main`.
