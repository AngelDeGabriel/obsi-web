# OBSI · propuesta de sitio

Página de OBSI (software a la medida, Veracruz). Es un sitio estático: HTML, CSS y JavaScript, sin frameworks, sin librerías y sin paso de compilación.

## Cómo correrlo

Necesitas Python 3.

```sh
python3 servidor.py
```

Abre http://127.0.0.1:8765/. El servidor manda `Cache-Control: no-store`, así el navegador no mezcla archivos viejos y nuevos. No lo abras con `file://`: los módulos de JavaScript no cargan así.

Para verlo desde un celular en la misma red wifi, corre `python3 servidor.py 8765 0.0.0.0` y entra con la IP de la computadora (en Mac: `ipconfig getifaddr en0`).

## Dónde está la animación de partículas

| Archivo | Qué hace |
|---|---|
| `index.html` | La sección `.escena-manos` con `data-anim="particulas"` y las cinco frases de la escena. |
| `js/main.js` | Encuentra cada `data-anim` y carga su módulo. |
| `js/animaciones/particulas.js` | El arranque: carga el motor y los datos cuando el hero ya entró. |
| `js/animaciones/particulas-motor.js` | Todo el dibujo: la nube, la hoja que se deshace, las cinco etapas de la escena y el modo de menos movimiento. |
| `js/animaciones/particulas-datos.js` | Los puntos de cada forma, ya calculados: logo, manos, mano con celular, íconos, orillas (`BORDES`) y aristas del cristal (`ARISTAS`). |
| `js/animaciones/particulas-datos-mas.js` | Puntos extra de las manos y del celular; solo se cargan en escritorio. |
| `js/animaciones/util.js` | Bucle único de cuadros y listener único de scroll, compartidos por todas las animaciones. |
| `css/animaciones/particulas.css` | La escena *sticky* de 300svh y las frases. |
| `docs/lab/particulas-logo-scroll-demo.html` | La demo aprobada del Lab, que fue la referencia. |

## Con qué está hecha

- WebGL, con un solo dibujo por cuadro. Si el equipo no tiene WebGL, o los shaders no compilan, usa Canvas 2D con un trazo por color. Ambos se ven igual.
- Sin librerías. Densidad de pantalla limitada a 2.
- Cantidad de partículas según el equipo: 16 000 en escritorio, 7000 en equipos con 4 núcleos o menos o con 4 GB o menos, y 6000 en celular, táctil o con ahorro de datos.
- Cuando no hay partículas a la vista, el bucle se detiene.

## ¿Carga algo de internet?

No. Las fuentes están en `assets/fonts` y los datos de las formas son archivos del mismo sitio; no usa CDN ni servicios externos. Los únicos enlaces externos son de navegación: los botones de WhatsApp (`wa.me`) y el enlace a la demo de Gaya Calidad.

## De dónde salen las formas

El navegador no procesa ninguna imagen: todas las formas llegan ya convertidas en puntos.

- **Manos y mano con celular:** imágenes generadas con Gemini (`docs/lab/imagenes/manos-gemini.jpeg` y `docs/lab/imagenes/manoconcelular.jpeg`), convertidas a puntos en Python para la demo del Lab: más brillo, más puntos.
- **Logo y palabra OBSI:** muestreados del logo completo dentro de la demo del Lab.
- **Cristal:** sus aristas y caras salen del isotipo real (`assets/logo/obsi-isotipo.png`, a partir de su canal alfa); el relleno, de los puntos del isotipo.
- **Íconos (web, app, engrane):** muestreados del mismo dibujo de la demo.
- **Contorno del teléfono:** un rectángulo redondeado calculado en el motor.
- **Orillas (`BORDES`) y aristas (`ARISTAS`):** generadas fuera de línea sobre los mismos puntos.

### Regenerar orillas y aristas

Las orillas y las aristas se generan con `herramientas/particulas/gen-bordes.mjs` (Node 22 y Google Chrome, sin dependencias; `cdp.mjs` abre Chrome para leer los pixeles del isotipo). Córrelo desde la raíz del repo:

```sh
node herramientas/particulas/gen-bordes.mjs --vista /tmp/bordes.png   # solo revisar (no escribe nada)
node herramientas/particulas/gen-bordes.mjs --escribir                 # BORDES
python3 servidor.py                                                    # en otra terminal, para --aristas
node herramientas/particulas/gen-bordes.mjs --aristas --escribir       # BORDES y ARISTAS
```

- `--escribir` reemplaza los bloques `BORDES` y `ARISTAS` en `particulas-datos.js` y `particulas-datos-mas.js`, y deja igual todo lo demás.
- `BORDES` sale idéntico cada vez.
- `ARISTAS` usa azar: cada corrida da otra muestra, que se ve igual.
- Sin `--aristas`, el script no toca las aristas que ya están en los datos.
- Los ajustes van en la variable `CFG`; están explicados al principio del script.
- En otro sistema, indica la ruta de Chrome con la variable `CHROME`.

Pendiente: los scripts de Python que convirtieron las imágenes de Gemini y el logo en los puntos de la demo (`LOGO`, `MANOS`, `CEL`). No están en este repositorio ni en la carpeta del Lab de esta computadora: los datos actuales salen de la demo ya armada.

## Cómo avanza

- Con el scroll. La escena "en buenas manos" mide 300svh y tiene un marco fijo (*sticky*) con cinco etapas: cristal → manos → anillos con app, web y engrane → logo OBSI → mano con celular. Hay una frase por etapa.
- El avance se suaviza: aunque bajes rápido, la secuencia se ve completa. Al soltar el scroll, todo llega a la figura de la etapa más cercana en 500 ms.
- Antes de la escena, la hoja del hero se deshace en partículas y forma la nube, que cae tenue detrás de la franja y de Servicios. Desde Proceso, la nube se apaga.
- En escritorio, la nube sigue al cursor y las figuras se apartan de él. En reposo, las figuras respiran levemente.
- Con "reducir movimiento" activado no hay nube ni hoja: cada etapa muestra su figura final, quieta, y cambia a la siguiente con un fundido de 200 ms.

## Qué se probó en celular

Se probó en Chrome *headless* con la vista emulada a 390 × 844 y a 768 × 1024, además de escritorio a 1280 × 800, con la CPU 4 veces más lenta:

- Cuadros a 390 px: p95 de unos 9 ms.
- Sin errores en consola y sin scroll horizontal.
- Con WebGL y con Canvas 2D.
- Con reducir movimiento.

Pendiente: probar en un celular real y en Safari (iPhone).

## Publicación

`netlify.toml` publica solo `index.html`, `privacidad.html`, `css`, `js` y `assets`; `docs/`, `demos/` y `herramientas/` se quedan fuera.

Pendiente: conectar Netlify.
