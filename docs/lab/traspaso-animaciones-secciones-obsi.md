# Traspaso al proyecto OBSI Web: 4 animaciones de sección ✅ aprobadas

**Del Lab de Animaciones al proyecto OBSI Web.** Aprobadas por Gabs el 7 dic 2026. Se hicieron a partir de las capturas reales de la web. Este archivo dice qué es cada animación, dónde se propone ponerla y cuánto pesa. **OBSI Web decide la ubicación final y arma el prompt de cada rama.**

- **Demo aprobada (fuente de verdad):** `obsi/animaciones-secciones-demo.html`. Ábrela con servidor local. Cada animación tiene su botón "Repetir".
- **Recursos:** ninguno. Todo es HTML, CSS y SVG, sin imágenes.
- **En la web real:** usar los tokens, colores y fuentes del repo, no los hex ni las Google Fonts de la demo. Si el repo ya trae su utilidad de animación o scroll (`util.js`), usarla en vez del `IntersectionObserver` y el `requestAnimationFrame` propios de la demo.

---

## 1. Orden sugerido (una rama y un commit por animación)

Primero van estas 4 porque son ligeras, se integran rápido y no dependen de nada. **Después** van las partículas, que son pesadas y cambian el acomodo.

| Orden | Rama | Animación | Sección real |
|---|---|---|---|
| 1 | `anim/franja-iconos` | Íconos que se trazan | Franja (debajo del hero) |
| 2 | `anim/gaya-revision-toque` | Toque en B | Gaya Calidad, paso "Una app táctil" |
| 3 | `anim/gaya-tablero-cifras` | Cifras que cuentan | Gaya Calidad, paso "Un tablero para Dirección" |
| 4 | `anim/gaya-lote-sin-senal` | Sin señal → Sincronizado | Gaya Calidad, paso "Trazabilidad por lote, sin internet" |
| 5 | `anim/particulas` | Partículas (ver `traspaso-particulas-obsi.md`) | Toda la página |

**Ojo con Gaya:** la tableta de Gaya cambia de pantalla según el paso del texto. Las animaciones 2, 3 y 4 deben arrancar **cuando su pantalla se vuelve visible dentro de la tableta**, no cuando la sección entra en pantalla. Cada una corre una vez por visita. Si el usuario regresa al mismo paso, se muestra ya terminada.

**Ojo con el Tablero:** el hero termina en el mismo Tablero de Dirección. Si ahí ya hay count-up, no hay que repetirlo igual en Gaya. OBSI Web decide en cuál de los dos va.

---

## 2. Fichas

Las 4 usan la misma curva del sitio, `cubic-bezier(.22,1,.36,1)`, con duraciones de 200 a 800 ms. Solo animan transform y opacity, más stroke-dashoffset en trazos SVG pequeños.

### A. Íconos de la franja que se trazan · 🟢 ligera
- **Técnica:** *stroke draw* de SVG con `pathLength="1"`, de `stroke-dashoffset` 1 a 0 en 600 ms, con 180 ms entre íconos. El texto entra con fade y 6 px hacia arriba.
- **El truco del wifi:** los arcos arrancan tenues (opacidad .25, como "buscando señal") y se encienden de adentro hacia afuera cada 120 ms.
- **Requisito:** los íconos de la franja tienen que ser SVG con trazo (stroke), no relleno. Si hoy son de relleno, se rehacen como en la demo.

### B. Toque en B (pantalla Revisión) · 🟡 media
- **Secuencia (2.3 s):** un dedo (círculo semitransparente) aparece en 300 ms y viaja a B en 700 ms. Al tocar, la tarjeta se hunde con `scale(.96)` en 120 ms. Luego le sale un borde blanco con palomita y una onda; D y E bajan a opacidad .45. Después, el panel sale hacia la izquierda y entra uno limpio. El texto "muestra 12" cambia a "muestra 13".
- **Por qué es media:** es la más larga y tiene varios pasos encadenados, pero todo es transform y opacity.
- **Pantalla:** igual a la real ("Lote 0427, muestra 12", "Estado de la muestra", tarjetas B verde, D dorada y E roja).

### C. Cifras que cuentan (Tablero de Dirección) · 🟢 ligera
- **Técnica:** las tarjetas entran con fade y 12 px hacia arriba, con 80 ms entre una y otra. Las cifras 86 %, 3, 410 y 30 cuentan en 800 ms y frenan al final. Es la Receta 1 de la skill animaciones-web, sin blur.
- **Anillo de 86 %:** se agregó en la demo, pero la pantalla real no lo tiene. **Es opcional.** Si se usa, se dibuja de 0 a 86 % en 800 ms.
- **Accesibilidad:** la cifra que cuenta lleva `aria-hidden` y el valor final va en texto para lector de pantalla. Usar `tabular-nums` para que los números no bailen.

### D. Sin señal → Sincronizado (Lote 0427) · 🟢 ligera
- **Secuencia (~3 s):** la línea verde baja (`scaleY`) mientras se llenan los puntos Recepción, Secado y Clasificado, con 270 ms entre cada uno. "Clasificado" late 3 veces con un halo dorado. El aviso cambia tres veces, cada mensaje entrando desde abajo:
  1. "Sin señal: 14 registros guardados en el equipo".
  2. "Señal de vuelta: enviando 14 registros…", con una barrita (`scaleX`) de 800 ms.
  3. "Sincronizado: 14 registros enviados ✓".
- **Accesibilidad:** el aviso lleva `role="status"`.

---

## 3. Semáforo de peso (skill rendimiento-animaciones)

| Animación | Peso | ¿Se traba? | Optimización ya aplicada (se ve igual) |
|---|---|---|---|
| Íconos franja | 🟢 | No, en ningún equipo | 3 SVG chicos; arranca una sola vez |
| Toque en B | 🟡 | No; solo transform y opacity | Temporizadores que se cancelan al repetir; `contain: layout paint` en la pantalla |
| Cifras | 🟢 | No | Un solo `requestAnimationFrame` para todos los contadores; escribe el texto solo si cambia |
| Sin señal | 🟢 | No | Línea y barra con `scaleY`/`scaleX`, no con height ni width; el halo late 3 veces, no infinito |

**Prueba:** Chrome DevTools → Performance → CPU 4× → que ningún cuadro pase de 50 ms. Probar en 1280×800, 768×1024 y 390 px. Safari y tableta real quedan pendientes de probar.

---

## 4. Reglas comunes

- **Disparo:** al hacerse visible, una sola vez, después del primer pintado (doble rAF).
- **prefers-reduced-motion:** todo aparece ya en su estado final con un fundido de 200 ms, sin dedo, sin conteo y sin trazos.
- **Celular (<820 px):** las mismas animaciones con tamaños menores (la demo ya lo hace). No hay hover en ninguna.
- **Repetir:** los botones "Repetir" son solo de la demo y no van en la web.
