# OBSI — Mapa de la nueva página (para aprobar)

Estado: 💡 idea → falta tu aprobación del mapa antes del boceto en HTML.
Fuente de la información: sitio actual https://obsi.0bsi.workers.dev/ (solo se tomó el contenido; el diseño y el acomodo son nuevos).

---

## 1. Lo que dice hoy el sitio (solo información)

- **Qué es OBSI:** desarrollo de software a la medida, hecho en Veracruz, México.
- **Frase principal:** "Software a la medida que hace crecer tu negocio".
- **Servicios:**
  1. **Apps móviles:** Android e iOS con una sola base de código; notificaciones, pagos, mapas, publicación en tiendas.
  2. **Sistemas web:** paneles administrativos, portales para clientes, sitios rápidos.
  3. **Automatización:** integración entre sistemas, reportes automáticos, bots y flujos con IA.
  4. **Software a la medida:** análisis de la operación, diseño de la solución y soporte después.
  - Extra: botón "¿tu idea no encaja? pide una propuesta".
- **Proceso (3 pasos):** platicamos → diseñamos y construimos en entregas cortas → lanzamos con acompañamiento y capacitación.
- **Proyecto:** **Gaya Calidad** para Gaya Vainilla y Especias (Gutiérrez Zamora, Ver.), en beta. Sistema de calidad e inocuidad para el beneficiado de vainilla: app táctil, tablero para Dirección, trazabilidad por lote, funciona sin internet. Ionic + Angular, Capacitor, Laravel, MySQL. Demo: https://gayacalidad.0bsi.workers.dev/ (datos de ejemplo).
- **Equipo:** Josué Pérez Tapia (CEO y backend) · Andrey Emilio Cabriales Ramírez (producto y web) · Ángel de Gabriel Aparicio Maldonado (móvil).
- **Preguntas frecuentes:** costo (propuesta sin compromiso tras la primera plática), tiempos (semanas para lo sencillo, meses para sistemas completos), ¿necesito saber de tecnología? (no), ¿hay soporte después? (sí).
- **Contacto:** tel. y WhatsApp 782 166 3819 · contacto.obsi@gmail.com · Veracruz, México.
- **Marca:** isotipo + palabra "OBSI" (`/marca/obsi-isotipo.webp`); color de tema #060b1f (azul casi negro).
- **No tiene:** testimonios, logos de clientes, cifras, fotos del equipo, aviso de privacidad (el enlace está vacío).

---

## 2. Para quién es y qué debe hacer al final

- **Visitante típico:** dueño o encargado de un negocio de la región (agro, comercio, servicios) que tiene un proceso en papel, Excel o WhatsApp y no sabe de tecnología.
- **Acción principal (una sola):** escribir por **WhatsApp** para platicar el proyecto.
- **Lo que tiene que creer antes:** 1) entienden mi negocio, 2) ya lo hicieron con alguien como yo (Gaya), 3) son personas reales y cercanas, 4) empezar no me compromete.

Ese es el orden de las secciones de abajo.

---

## 3. Mapa de secciones

Pesos: 🟢 ligera · 🟡 media · 🔴 pesada (skill rendimiento-animaciones).

### 1. Navegación
- **Objetivo:** ubicarse y tener WhatsApp siempre a la mano.
- **Contenido:** logo OBSI · Servicios · Proyectos · Equipo · Preguntas · botón "Platiquemos" (WhatsApp) a la derecha. En celular: barra inferior fija con el botón de WhatsApp.
- **Animación:**
  - A. La barra se vuelve sólida y más delgada al bajar; se esconde al bajar y vuelve al subir. 🟢 (translateY + opacity de un fondo ya pintado).
  - B. El botón WhatsApp hace un "respiro" sutil una sola vez tras 8 s. 🟢

### 2. Hero (primera pantalla)
- **Objetivo:** decir qué hacen y para quién en 3 segundos.
- **Contenido:** título concreto, por ejemplo "Convertimos el papel y el Excel de tu negocio en apps y sistemas" (frase actual como subtítulo) · botón principal WhatsApp · botón secundario discreto "Ver un proyecto real" · a la derecha, **la pantalla real del Tablero de Gaya** (no una ilustración genérica).
- **Animación:**
  - A. **Entrada en capas**: título palabra por palabra que sube desde una máscara, luego subtítulo, botones y al final la pantalla. 🟢
  - B. **"Del papel a la app"**: una hoja de libreta dibujada se dobla/desvanece y se transforma en la pantalla del tablero (morph con clip-path + opacity). 🟡 (clip-path; se hace una vez).

### 3. Prueba rápida (franja)
- **Objetivo:** dar confianza antes de bajar más.
- **Contenido:** "Hecho en Veracruz" · proyecto en uso con Gaya Vainilla y Especias · funciona sin internet. ⚠️ Faltan cifras o logos reales (ver preguntas).
- **Animación:**
  - A. Si hay cifras reales: count-up al aparecer (receta ya aprobada en animaciones-web). 🟢
  - B. Si no hay cifras: frases que entran escalonadas desde abajo. 🟢

### 4. Qué hacemos (servicios con jerarquía)
- **Objetivo:** que el visitante se reconozca en un problema.
- **Contenido:** **Software a la medida** como servicio grande (es el que une todo); Apps móviles, Sistemas web y Automatización como bloques menores, cada uno con 2 o 3 ejemplos concretos y su enlace de WhatsApp con texto prellenado. Al final: "¿Tu idea no encaja? Cuéntanos".
- **Animación:**
  - A. **Mini-escenas por servicio** al pasar el cursor o tocar: el móvil vibra con una notificación, el panel web llena una tabla, la automatización mueve un archivo de una caja a otra. 🟢 (puro transform, SVG pequeño).
  - B. Los bloques se "acomodan" al entrar como piezas que caen en su lugar con un rebote leve. 🟢

### 5. Cómo trabajamos (proceso)
- **Objetivo:** quitar el miedo a empezar.
- **Contenido:** 1 Platicamos (gratis, sin compromiso) → 2 Diseñamos y construimos en entregas cortas → 3 Lanzamos y te capacitamos.
- **Animación:**
  - A. **Línea que se dibuja con el scroll** uniendo los 3 pasos; cada paso se enciende cuando la línea llega. 🟡 (stroke-dashoffset atado al scroll; un solo trazo).
  - B. Alternativa ligera: cada paso entra al aparecer, sin atarlo al scroll. 🟢

### 6. Proyecto destacado: Gaya Calidad (caso)
- **Objetivo:** la prueba más fuerte: ya lo hicieron.
- **Contenido:** problema (control de calidad del beneficiado en papel) → solución (app táctil, tablero, trazabilidad por lote, sin internet) → resultado (⚠️ falta dato real) · tecnologías · botón "Ver demo".
- **Animación:**
  - A. **Scroll narrativo (sticky)**: la pantalla queda fija mientras el texto avanza, y en cada paso cambia lo que muestra (app táctil → tablero → lote). 🟡 (crossfade de imágenes; nada de video).
  - B. **El tablero cobra vida**: reutilizar la entrada aprobada (dona que se dibuja, barras que crecen, count-up) dentro de un marco de laptop. 🟡 (sin blur en celular, como ya se decidió).

### 7. Equipo
- **Objetivo:** que vean personas reales y cercanas.
- **Contenido:** Josué, Andrey y Ángel con rol, una línea personal y foto (⚠️ faltan fotos).
- **Animación:**
  - A. Foto que pasa de dibujo/silueta a foto real al aparecer (fundido entre dos capas). 🟢
  - B. Tarjetas que se inclinan un poco siguiendo el puntero (tilt). 🟢 (solo en escritorio; en táctil, respuesta al toque).

### 8. Preguntas frecuentes
- **Objetivo:** resolver dudas de dinero y tiempo.
- **Contenido:** las 4 preguntas actuales.
- **Animación:**
  - A. Acordeón que abre con altura animada vía `grid-template-rows` y el "+" que gira a "×". 🟢/🟡
  - B. Sin más; aquí lo útil es que sea rápido.

### 9. Cierre
- **Objetivo:** repetir la acción con otras palabras.
- **Contenido:** "¿Tienes un proceso que te quita tiempo? Platiquémoslo" · botón grande WhatsApp · correo y teléfono.
- **Animación:**
  - A. Una burbuja de chat de WhatsApp que se "escribe" sola ("Hola OBSI, quiero…"), con los tres puntitos. 🟢
  - B. Fondo con la textura de la vaina/hojas moviéndose muy lento. 🟡 (solo transform; se pausa fuera de pantalla).

### 10. Pie
- **Contenido:** logo, contacto, Veracruz, enlaces, aviso de privacidad (⚠️ hay que escribirlo).
- **Animación:** ninguna. 🟢

---

## 4. Semáforo general

| Animación | Peso | ¿Se traba? | Optimización (se ve igual) |
|---|---|---|---|
| Entrada en capas del hero | 🟢 | No | Arrancar tras el primer pintado (doble rAF) |
| Papel → app (morph) | 🟡 | Quizá en celulares viejos | Una sola vez; en celular, fundido simple |
| Count-up | 🟢 | No | Un solo rAF, tabular-nums |
| Mini-escenas de servicios | 🟢 | No | SVG pequeño, solo transform |
| Línea del proceso con scroll | 🟡 | Poco | Un solo trazo; IntersectionObserver |
| Sticky de Gaya | 🟡 | Si fueran videos sí; con imágenes no | Imágenes WebP con carga diferida |
| Tablero dentro de laptop | 🟡 | El blur en celulares | Modo lite sin blur (ya aprobado) |
| Tilt del equipo | 🟢 | No | Solo con puntero fino |
| Fondo de cierre | 🟡 | En portátiles viejas | Pausar fuera de pantalla |

Todo respeta `prefers-reduced-motion` (solo fundidos cortos) y usa una sola curva: `cubic-bezier(.22,1,.36,1)`.

---

## 5. Información que falta o está floja (no se inventó)

1. **Resultado real de Gaya:** resuelto con un resultado cualitativo, sin cifras: "En prueba en Gaya Vainilla y Especias: las revisiones de calidad ya se capturan en tableta, sin papel, y cada lote se puede rastrear." Si después hay cifras verificables, se pueden sumar. Nombre y logo de Gaya: sí se pueden usar (confirmado por el dueño).
2. **Testimonio:** ¿alguien de Gaya podría dar 1 o 2 frases reales?
3. **Fotos del equipo** (o ¿prefieren ilustración?).
4. **Más proyectos o clientes**, aunque sean escolares o pequeños.
5. **Cifras verificables** (proyectos, años, etc.). Si no hay, no ponemos cifras.
6. **Logo en vector (SVG)** y colores de marca además del #060b1f. ¿Hay manual de marca?
7. **Redes sociales** (Facebook, Instagram, LinkedIn, GitHub de la empresa).
8. **Aviso de privacidad:** hoy está vacío.
9. **Repositorio y hosting:** ¿se queda en Cloudflare Workers o pasa a Netlify? ¿Quién más edita (Josué, Andrey)?
10. **A quién le venden más:** ¿agro, comercio, gobierno…? Cambia los ejemplos de la sección de servicios.

---

## 6. Cómo sacar imaginación para animaciones (sin copiar)

La idea: **la animación sale de la historia del contenido, no de una galería.**

1. **Pregunta "¿qué pasa aquí en la vida real?"** Cada sección cuenta algo. El proceso es un camino → una línea que avanza. La automatización mueve cosas solas → algo que viaja de una caja a otra. Gaya pasa del papel a la tableta → el papel se convierte en pantalla.
2. **Usa verbos, no efectos.** Escribe un verbo por sección: *aparecer, unir, transformar, llenar, ordenar, respirar*. Después buscas cómo se ve ese verbo. "Unir" da ideas propias; "fade-in" no.
3. **Roba del mundo físico, no de otras webs.** Cómo se dobla una hoja, cómo cae una carta, cómo se llena un vaso, cómo se ordenan fichas. Graba con el celular algo real que te guste y analízalo como hacemos con los videos.
4. **Del material del cliente.** OBSI trabajó con vainilla: la vaina, las etiquetas de lote, el secado al sol. Eso nadie más lo tiene.
5. **Las referencias sirven para la técnica, no para la idea.** Si en Awwwards ves algo, pregúntate *por qué funciona* (el ritmo, el orden, la curva) y aplica ese porqué a tu historia.
6. **Restricción creativa.** "Solo puedo mover una cosa por sección" o "solo opacity y transform" obligan a ser ingenioso.
7. **Libreta de ideas.** Cada vez que algo te guste, anota en 1 línea: qué se movió, hacia dónde, qué tan rápido y qué sentiste. Con el tiempo combinas piezas y salen cosas tuyas.

## 7. Cómo pasar una animación de tu mente a algo pulido

1. **Descríbemela como una escena** (no importa el nombre técnico): qué está al principio, qué pasa, cómo termina, qué debe sentirse (rápido, suave, juguetón, serio). Si puedes, un dibujo rápido de 3 cuadros (inicio, mitad, final) o un video grabando tu mano moviendo un papel.
2. **Yo la nombro y la traduzco**: técnica, duración, curva y peso. Te pregunto lo que no quede claro en lugar de adivinar.
3. **Demo rápida** con datos inventados.
4. **Ajustes en un solo mensaje**, usando este vocabulario para ser precisos:
   - **Tiempo:** más rápido / más lento (ej. 400 ms → 600 ms).
   - **Curva:** que frene suave al final / que rebote / que arranque de golpe.
   - **Dirección y distancia:** desde abajo, poquito (8 px) o mucho (40 px).
   - **Orden:** quién entra primero y cuánto espera el siguiente (stagger).
   - **Intensidad:** más sutil / más notoria.
5. **Revisión de calidad** (skill review-animations) y semáforo de peso.
6. **✅ Aprobada:** código en un solo archivo para CodePen + prompt para Claude Code. **❌ Descartada:** anotamos por qué.

Truco: compárala siempre **lado a lado con tu idea** y di qué se siente distinto, aunque no sepas el término. "Se siente pesada" o "llega muy de golpe" ya me dice mucho.
