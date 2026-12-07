# Traspaso al proyecto OBSI Web: animación de partículas ✅ aprobada

**Del Lab de Animaciones al proyecto OBSI Web.** Revisado contra las capturas reales de la web (7 dic 2026). Este archivo explica qué es la animación, dónde se propone ponerla, cuánto pesa y qué recursos usa. **OBSI Web decide la ubicación final** y arma el prompt para Claude Code en la rama `anim/particulas`, siguiendo el `CLAUDE.md` del repo.

- **Demo aprobada (fuente de verdad):** `obsi/particulas-logo-scroll-demo.html`. Ábrela con servidor local y bájala completa.
- **Imágenes originales de Gemini:** `obsi/manos-gemini.jpeg`, `obsi/mano-celular-gemini.jpeg`, `obsi/flor-vainilla-gemini.jpeg`, `obsi/planta-vainilla-gemini.jpeg`.
- **Logo:** `obsi/logo/obsi-logo-completo.png` (ya muestreado dentro de la demo).

---

## 1. Ficha técnica

| Campo | Valor |
|---|---|
| Nombre | Partículas OBSI (`anim/particulas`) |
| Técnica | *Particle morphing* atado al scroll + escena *sticky* (*scrollytelling*) + nube con *parallax* por capas |
| Dónde se dibuja | Una sola capa `<canvas>` 2D fija detrás de todo (`position:fixed; inset:0; z-index:0; pointer-events:none`). El contenido va encima. |
| El truco | Cada partícula tiene un lugar en la nube y un lugar en cada forma. El scroll decide hacia qué forma va y cada partícula llega con su propio retraso. Las formas salen de imágenes convertidas en puntos **antes** (en Python): más brillo = más puntos. El navegador no procesa ninguna imagen. |
| Disparadores | Scroll (formas), cursor (la nube lo sigue, las formas se apartan, el cristal se inclina), hover o toque (Equipo, botón de WhatsApp) |
| Curva | Seguimiento exponencial, que frena solo y se puede interrumpir. Las formas cambian a mitad de cada tramo y se sostienen el resto. |

## 2. Recorrido por sección (propuesta del Lab)

| # | Sección real | Qué hacen las partículas |
|---|---|---|
| 1 | **Hero** | **Abre con lo que ya existe:** `hero-entrada` y `papel-app`, que termina en el Tablero de Dirección de la derecha. Arriba del todo **no hay nube**. En el momento en que la hoja de `papel-app` se convierte en el tablero, la hoja **se deshace en partículas** que caen y forman la nube. Eso pasa por tiempo, al terminar papel → app, no por scroll. En la demo: la hoja se sostiene 1.2 s y **se deshace en 700 ms**; si el usuario baja antes, se va antes. |
| 2 | Franja | La nube cae tenue. |
| 3 | **Escena nueva "en buenas manos"** (sección alta 400vh, marco sticky de pantalla completa) | La nube se junta en el **cristal** (isotipo) que brilla → entran **dos manos** (imagen de Gemini) y se acercan → **anillos con app, web y engrane girando** → todo se funde en el **logo OBSI** sostenido por las manos → **las manos se transforman en la mano que sostiene el celular** ("…y lista en tu celular"). Hay 5 etapas, cada una con su imán de scroll. Las manos giran en 3D de forma sutil, respiran y sueltan polvo por las puntas, con un **barrido de luz** cada pocos segundos. Textos grandes centrados arriba, uno por etapa. |
| 4 | **Servicios** | **Sin formas.** En la web real no hay hueco libre: título a la izquierda, párrafo a la derecha y tarjetas abajo. Por eso la mano con celular pasó a ser la última etapa de la escena. Las tarjetas son opacas, así que la nube tenue pasa por detrás sin afectar el contraste. |
| 5 | Proceso (banda clara) | La banda es opaca y tapa las partículas. Se deja así a propósito. |
| 6 | **Gaya** | **Planta de vainilla → flor → dona y barras del tablero** según bajas. La flor se deshoja de afuera hacia adentro. En la web real, la columna izquierda tiene los textos y la derecha las pantallas sticky, así que **no hay hueco**. Recomendación: **(A)** un intermedio corto (~80vh) antes del sticky, con "Gaya Calidad" grande y la planta → flor → dona al centro. Alternativa **(B)**: que suceda a la derecha del párrafo de entrada, antes de que aparezca la primera pantalla. Nunca encima de las pantallas. |
| 7 | **Equipo** | En la web real, `.persona__foto` es un **pentágono con iniciales de ~50 px**, demasiado chico para partículas. Recomendación: agrandarlo a **~110 px**, solo con el contorno (sin relleno) y la silueta de partículas adentro; quitar las iniciales mientras no haya fotos. Con hover o toque se vuelve el ícono de su rol: servidor para Josué, web para Andrey, celular para Ángel. Requiere que el círculo de la foto sea transparente. |
| 8 | Preguntas (banda clara) | Tapa las partículas, igual que Proceso. |
| 9 | **Cierre** | Se arma el logo OBSI arriba del título. Al pasar el cursor por el botón de WhatsApp (o al tocarlo) **estalla y se rearma**. Debe convivir con `chat-cierre`, así que hay que acomodar el espacio. |

**Escena nueva, ubicación propuesta:** justo después de la franja y antes de Servicios. Así la historia queda *papel → nube → manos → servicios*. OBSI Web confirma si cabe ahí o va en otro punto.

## 3. Semáforo de peso (skill rendimiento-animaciones)

| Animación | Peso | ¿Se traba? ¿Dónde? | Optimización ya aplicada (se ve igual) |
|---|---|---|---|
| Capa de partículas completa | 🔴 pesada | Posible en celulares de gama baja o en equipos sin tarjeta gráfica (en una prueba lenta llegó a 44 fps) | Cantidad según el equipo: **16 000** en compu potente, **7000** con ≤4 núcleos o ≤4 GB, **3200** en celular, táctil o modo ligero. DPR máx. 1.5. Dibujo por lotes (20 rellenos por cuadro, orden por *counting sort*). Pausa con `visibilitychange`. Formas pre-muestreadas, sin procesar imágenes en el navegador. |
| Imán de scroll en la escena | 🟢 ligera | No | `scroll-snap-type: y proximity` con 4 imanes invisibles, uno por etapa. Es nativo. |
| Avance suavizado | 🟢 ligera | No | El avance persigue al scroll. Al soltar (o con solo la inercia del trackpad) se completa la etapa más cercana. Así no quedan formas a medias con scroll rápido. |
| Brillo del cristal | 🟢 ligera | No | Un solo degradado radial por cuadro. |

**Accesibilidad:** con `prefers-reduced-motion` la animación no se mueve. Cada forma aparece ya armada y solo se redibuja al hacer scroll. En táctil no hay hover: Equipo y el botón responden al toque.

**Prueba (incluir en el prompt):** Chrome DevTools → Performance → CPU 4× slowdown, bajando toda la página. Meta: 60 fps y ningún cuadro mayor a 50 ms. Probar en 1280×800, 768×1024 y 390 px, con scroll rápido de trackpad. Avisar si Safari o una tableta real quedan sin probar.

## 4. Cómo encaja con las reglas del repo (`CLAUDE.md`)

- Módulo `js/animaciones/particulas.js` con `iniciar(elementos)` y `css/animaciones/particulas.css` bajo `[data-anim~="particulas"]`. Se activa con `data-anim="particulas"` y su `<link>` en el `<head>`.
- **Importante:** la demo usa su propio `requestAnimationFrame` y sus propios listeners de scroll. En el repo eso está **prohibido**: hay que pasarlo a `enCadaCuadro(fn)` y `alHacerScroll(fn)` de `util.js`, y usar `reducedMotion`, `esTactil`, `esCelular` y `modoLite` de ahí.
- Los puntos del logo, las manos, la flor, la mano con celular y la planta están **dentro de la demo** como texto base64: `LOGO_B64`, `MANOS_B64`, `FLOR_B64`, `CEL_B64` y `PLANTA_B64`. Conviene moverlos a un archivo de datos aparte, por ejemplo `js/animaciones/particulas-datos.js`, y cargarlo después del primer pintado. No hay que volver a convertir las imágenes.
- Formato de cada punto: imágenes = x (uint16) + y (uint16) + brillo (uint8), 5 bytes por punto. Logo = x, y (uint16, 0–1000) + r, g, b, 7 bytes por punto.
- Colores de partículas: `#EAF3FA`, `#80CDF0`, `#3380BA`, `#195C95` (hielo, destello, cristal, cobalto oscuro).
- El panel de prueba (Normal / Ligero / Movimiento reducido) **no va** en el sitio.
- Un commit por cambio aprobado, en la rama `anim/particulas`, con deploy preview antes de pasar a `main`.

## 5. Decisiones para OBSI Web

> **Pedido de Gabs:** la nota del principio (la hoja escrita a mano de `papel-app`) **tarda mucho en quitarse**. Acortarla para respetar la regla del proyecto: cada paso de la transformación debe usar los tokens `--t-media` (500 ms) o `--t-larga` (800 ms), sin esperas largas, y la nota debe irse en máx. ~1.5 s desde que carga la página. Si el usuario hace scroll antes, que se termine de inmediato.

> Nota de las capturas: la **franja** (Hecho en Veracruz · En uso con Gaya · Funciona sin internet) aparece **dos veces seguidas**. Revisar si está duplicada en el HTML o si solo se ve así en la captura.


1. Confirmar la ubicación de la escena nueva (propuesta: entre la franja y Servicios) y sus textos.
2. Cómo convive la hoja que se deshace con el final real de `papel-app`: cambiar la hoja del DOM por partículas en ese momento.
3. Gaya: elegir A (intermedio antes del sticky, recomendado) o B (junto al párrafo de entrada) para planta → flor → dona.
4. Equipo: agrandar el pentágono a ~110 px, solo con contorno, con la silueta de partículas adentro.
5. Cierre: dónde va el logo sin chocar con `chat-cierre`.
