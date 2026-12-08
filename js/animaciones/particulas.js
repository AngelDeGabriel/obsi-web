// Partículas OBSI · pesada (🔴)
// Una sola capa <canvas> fija detrás del contenido (WebGL; 2D si no hay).
// Cada partícula tiene un lugar en la nube y uno en cada forma; el scroll
// decide hacia qué forma va y cada una llega con su propio retraso (particle
// morphing + escena sticky).
//
// Recorrido:
//   · Hero: no hay nube. Cuando papel-app quita la hoja (evento
//     "papel:deshacer"), la hoja se vuelve partículas que caen en 800 ms
//     (--t-larga) y nace la nube. Mientras cae, el lienzo va encima del
//     tablero; después vuelve detrás del contenido.
//   · Franja y Servicios: la nube cae tenue (las tarjetas son opacas).
//   · Escena "en buenas manos" (data-anim="particulas", 300svh): cristal →
//     manos → anillos con app, web y engrane → logo OBSI → mano con celular.
//     Una frase por etapa. Sin imanes de scroll (scroll-snap): atrapaban la
//     rueda del mouse en la primera etapa. Al soltar el scroll, la forma
//     termina de armarse en la etapa más cercana (avance suavizado).
//   · Desde Proceso (banda clara, opaca) la nube se apaga y el lienzo se pausa.
// Cantidad según el equipo: 16 000 (la densidad de la demo del Lab); 7000 con
// ≤4 núcleos o ≤4 GB; 6000 en celular, táctil o ahorro de datos. Los puntos de
// las formas están en particulas-datos.js (y los extra de las manos, solo para
// 16 000, en particulas-datos-mas.js); el dibujo, en particulas-motor.js. Se
// cargan cuando el hero terminó de entrar (este archivo es solo el arranque).
// Dibujo: WebGL, un solo dibujo por cuadro, con el borde de cada cuadrito
// suavizado igual que en 2D; si no hay WebGL, Canvas 2D con un trazo por color.
// Densidad de pantalla máxima 2.
// Figuras: 60 % de las partículas en la orilla (densa y brillante) y 40 % en el
// relleno (tenue); el cristal, con sus aristas y caras en líneas de puntos. Cada
// partícula tiene tamaño y brillo según su profundidad, y en reposo las figuras
// respiran (±1.5 %, solo con la escena a la vista; con menos movimiento, no).
// Usa el bucle único (enCadaCuadro) y el listener único de scroll de util.js;
// el bucle se detiene solo cuando no hay partículas a la vista.
// Menos movimiento: sin nube ni hoja; la escena muestra la figura final de
// cada etapa, quieta, y cambia de una a otra con un fundido de 200 ms.
// Sin JS o si falla: no hay lienzo y la escena es una banda corta con las frases.

import { trasPrimerPintado } from './util.js';

const PUNTOS_BASE = 7000; // puntos de manos en particulas-datos.js

function quitarAnimacion(seccion) {
  seccion.dataset.anim = seccion.dataset.anim.split(/\s+/).filter((n) => n !== 'particulas').join(' ');
}

export function iniciar(secciones) {
  const seccion = secciones[0];
  if (!seccion) return;
  // El motor y los puntos de las formas (~115 KB con gzip; +50 KB en escritorio
  // con 16 000) se piden cuando el
  // hero ya entró (evento de hero-entrada): no compiten con el primer pintado
  // ni con el elemento más grande del hero (LCP). Hacen falta hasta que se va
  // la hoja.
  let pedido = false;
  const cargar = () => {
    if (pedido) return;
    pedido = true;
    Promise.all([import('./particulas-motor.js'), import('./particulas-datos.js')])
      // En escritorio con 16 000 partículas, también los puntos extra de las manos.
      .then(([motor, datos]) => (motor.cuantas() > PUNTOS_BASE
        ? import('./particulas-datos-mas.js').then((mas) => motor.armar(seccion, datos, mas))
        : motor.armar(seccion, datos)))
      .catch((error) => {
        console.warn('[anim] "particulas" no arrancó:', error);
        quitarAnimacion(seccion);
      });
  };
  trasPrimerPintado(() => {
    const hero = document.querySelector('[data-anim~="hero-entrada"]');
    if (!hero || hero.dataset.heroPantalla === 'lista') return cargar();
    hero.addEventListener('hero:pantalla-lista', cargar, { once: true });
    setTimeout(cargar, 3000); // si la entrada del hero nunca avisa
  });
}
