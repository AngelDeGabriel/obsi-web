// Partículas OBSI · pesada (🔴)
// Una sola capa <canvas> 2D fija detrás del contenido. Cada partícula tiene un
// lugar en la nube y uno en cada forma; el scroll decide hacia qué forma va y
// cada una llega con su propio retraso (particle morphing + escena sticky).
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
// Cantidad según el equipo: 7000; 4500 con ≤4 núcleos o ≤4 GB; 2400 en
// celular, táctil o ahorro de datos. Los puntos de las formas están en
// particulas-datos.js; el dibujo, en particulas-motor.js. Los dos se cargan
// cuando el hero terminó de entrar (este archivo es solo el arranque).
// Usa el bucle único (enCadaCuadro) y el listener único de scroll de util.js;
// el bucle se detiene solo cuando no hay partículas a la vista.
// Menos movimiento: sin nube ni hoja; la escena muestra la figura final de
// cada etapa, quieta, y cambia de una a otra con un fundido de 200 ms.
// Sin JS o si falla: no hay lienzo y la escena es una banda corta con las frases.

import { trasPrimerPintado } from './util.js';

function quitarAnimacion(seccion) {
  seccion.dataset.anim = seccion.dataset.anim.split(/\s+/).filter((n) => n !== 'particulas').join(' ');
}

export function iniciar(secciones) {
  const seccion = secciones[0];
  if (!seccion) return;
  // El motor y los puntos de las formas (~115 KB con gzip) se piden cuando el
  // hero ya entró (evento de hero-entrada): no compiten con el primer pintado
  // ni con el elemento más grande del hero (LCP). Hacen falta hasta que se va
  // la hoja.
  let pedido = false;
  const cargar = () => {
    if (pedido) return;
    pedido = true;
    Promise.all([import('./particulas-motor.js'), import('./particulas-datos.js')])
      .then(([motor, datos]) => motor.armar(seccion, datos))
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
