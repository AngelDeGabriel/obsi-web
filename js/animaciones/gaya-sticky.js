// Caso Gaya · scroll narrativo: la tableta queda fija mientras el texto avanza
// y en cada paso cambia lo que muestra (app táctil → tablero → lote).
// Peso: media. Sin listener de scroll: un IntersectionObserver con una línea
// en el centro de la ventana avisa cuando un paso la cruza; solo entonces se
// leen las posiciones de los 5 pasos. El cambio es opacity + transform.
//
// Se pone data-anim="gaya-sticky" en el contenedor .caso. Cada .caso__paso y
// cada .caso__pantalla llevan data-pantalla="0|1|2".
// El estado vive en atributos del contenedor (el CSS hace el resto):
//   data-gs-pantalla  pantalla visible (sin atributo = la primera)
//   .gs-actual        el paso que manda (está cruzando el centro o ya lo pasó)
//   .gs-instante      cambio sin fundido (cuando la tableta no está a la vista)
// Solo escritorio (≥ 820 px) pinta el sticky; en celular las pantallas quedan
// una debajo de otra y aquí solo se actualizan atributos sin efecto visual.

import { enCadaCuadro, esCelular, mientrasVisible, preparar } from './util.js';

function prepararCaso(caso) {
  const pasos = [...caso.querySelectorAll('.caso__paso[data-pantalla]')];
  const pantallas = [...caso.querySelectorAll('.caso__pantalla[data-pantalla]')];
  const visor = caso.querySelector('.caso__dispositivo');
  if (!pasos.length || !pantallas.length || !visor) return;

  let pasoActual = -1;
  let pantallaActual = 0;
  let visorVisible = false;

  // Manda el último paso cuyo borde superior ya pasó el centro de la ventana.
  // Antes del primero, manda el primero. Así bajar y subir cambian en el mismo
  // punto (sin saltos ni histéresis), y un salto largo cae en el paso correcto.
  const elegir = () => {
    const medio = window.innerHeight / 2;
    let i = 0;
    pasos.forEach((p, k) => { if (p.getBoundingClientRect().top <= medio) i = k; });
    return i;
  };

  const sinFundido = () => {
    caso.classList.add('gs-instante');
    let cuadros = 0;
    enCadaCuadro(() => {
      if (++cuadros < 2) return true; // deja pintar el estado nuevo sin transición
      caso.classList.remove('gs-instante');
      return false;
    });
  };

  const aplicar = () => {
    const i = elegir();
    if (i === pasoActual) return;
    pasoActual = i;
    pasos.forEach((p, k) => p.classList.toggle('gs-actual', k === i));

    const nueva = Number(pasos[i].dataset.pantalla);
    if (nueva === pantallaActual) return;
    const [desde, hasta] = nueva > pantallaActual ? [pantallaActual, nueva] : [nueva, pantallaActual];
    pantallaActual = nueva;

    if (!visorVisible) sinFundido();
    else if (!esCelular()) {
      // Solo cambian las pantallas entre la anterior y la nueva.
      for (const pa of pantallas) {
        const n = Number(pa.dataset.pantalla);
        if (n > desde && n <= hasta) preparar(pa, 'opacity, transform', 2400);
      }
    }
    caso.dataset.gsPantalla = String(nueva);
  };

  // Línea de 0 px en el centro: avisa cada vez que un paso la cruza (en
  // cualquier dirección). Las lecturas de posición solo pasan entonces.
  const io = new IntersectionObserver(aplicar, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
  pasos.forEach((p) => io.observe(p));

  // Si la tableta no se ve, los cambios son instantáneos (llegar con un salto
  // o un enlace no muestra un fundido viejo). Al entrar se revisa el paso.
  mientrasVisible(visor, (visible) => {
    visorVisible = false;
    aplicar();            // al entrar o salir: ponerse al día sin fundido
    visorVisible = visible;
  });

  caso.classList.add('gs-listo');
}

export function iniciar(casos) {
  casos.forEach(prepararCaso);
}
