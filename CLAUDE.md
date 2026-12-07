# OBSI — sitio estático

**Regla 1: responder siempre en español** (mensajes, reportes, commits y comentarios del código).

Página de OBSI (software a la medida, Veracruz). HTML + CSS + JS sin frameworks ni librerías.
Contenido: solo lo de `docs/mapa-nueva-pagina-obsi.md`. No inventar cifras, testimonios ni resultados;
lo que falte va en `<p class="pendiente">Pendiente: …</p>`. Pantallas de Gaya siempre dicen "datos de ejemplo".
Equipo: por ahora solo iniciales, nombre y puesto. Fotos y una línea personal de cada uno quedan para después
(no inventarlas; cuando lleguen, van en `.persona__foto` y bajo `.persona__rol`).
Probar siempre con servidor local (`python3 servidor.py`: manda Cache-Control: no-store), nunca con file://.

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
  `mientrasVisible(el, fn)` (sigue observando), `enCadaCuadro(fn)` (bucle único de rAF), `alHacerScroll(fn)` (listener único), `trasPrimerPintado`,
  `preparar` (will-change solo mientras anima), `contar` (count-up).
- Prohibido: listeners de scroll propios, rAF propios, `will-change` permanente, `backdrop-filter`.
- Demos aisladas en `demos/<nombre>.html` (usan `css/estilos.css` y el módulo real). `--lentitud` (1, 2, 4)
  multiplica los tiempos de una animación para revisarla en cámara lenta; en el sitio no se define.

## Git
- Un commit por animación. Probarla sola antes de integrarla.
- Cada animación en su rama `anim/<nombre>`, una a la vez. Al terminar: explicar cómo probarla y detenerse.
- Netlify publica solo la lista blanca de `netlify.toml` (index.html, css, js, assets).

## Flujo de cada animación
1. Rama `anim/<nombre>` desde `main`; demo aislada si se pide; commit.
2. Push de la rama y revisión en navegador: `python3 servidor.py` (127.0.0.1:8765, sin caché) en la rama,
   `http://127.0.0.1:8765/` con DevTools en modo celular (390 px) además de escritorio.
   Prueba en celular real solo al final del proyecto (entonces: `python3 servidor.py 8765 0.0.0.0` y la IP de la Mac
   con `ipconfig getifaddr en0`, misma red wifi).
3. Esperar el OK del dueño en esa revisión. Sin OK no se une nada.
4. `git merge --no-ff anim/<nombre>` en `main`.
5. Etiqueta anotada `vX.Y-<nombre>` y `git push origin main --follow-tags`.
6. Borrar la rama local y remota (`git branch -d` y `git push origin --delete`).
   Si se descarta: borrar la rama sin tocar `main`.
- Pendiente: cuando se conecte Netlify, activar Branch deploys (Site configuration → Build & deploy →
  Branches and deploy contexts → All) y usar `https://anim-<nombre>--<sitio>.netlify.app` en el paso 2.
- Pendiente: cuando se conecte Netlify, juntar los CSS en el build (hoy son 11 hojas que bloquean el render;
  Lighthouse estima ~370 ms en móvil). En el repo siguen separados por animación; solo el `command` de
  `netlify.toml` los concatena en `dist/` en el mismo orden del `<head>` y cambia los `<link>` por uno solo.
  Repetir Lighthouse móvil y la regresión después.

## Pruebas y reportes
- Animaciones 🟢 (ligeras): probar solo 390 y 1280 px, sin CPU lenta, y solo la animación nueva.
- Prueba completa (1280, 768 y 390 px, CPU 4× más lenta, todas las animaciones) solo en las 🟡 y una vez al final.
- Siempre: sin errores en consola y sin scroll horizontal.
- Reporte al terminar: máximo 5 líneas (qué hizo, cómo verla, qué no se pudo probar).

## Si algo se rompe
- Netlify (inmediato, cuando esté conectado): Deploys → elegir el deploy anterior que funcionaba → **Publish deploy**.
- Git: `git revert -m 1 <commit-del-merge>` en `main` y push. Crea un commit nuevo que deshace la animación.
- Para volver a una versión etiquetada, revertir hasta ella; las etiquetas `vX.Y-<nombre>` marcan cada estado bueno.
- **Nunca** `git reset --hard` ni `git push --force` en `main`.
