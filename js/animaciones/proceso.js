// Proceso · línea que se llena con el scroll y pasos que se encienden.
// Peso: media (atada al scroll), pero por cuadro solo cambia un transform y,
// al cruzar un paso, una clase.
//   Escritorio: scaleX (línea horizontal). Celular (<820 px): scaleY (vertical).
//   La línea sigue al scroll directo, sin transición encima.
//   Los números se encienden (y se apagan al subir) con transición de 300 ms.
// Solo calcula mientras la sección está a la vista. Las medidas se toman al
// iniciar y cuando cambia el tamaño de la página, nunca en cada cuadro.
//
// Se pone data-anim="proceso" en .proceso (contiene .proceso__linea i y .paso).

import { alHacerScroll, mientrasVisible, reducedMotion } from './util.js';

const celular = window.matchMedia('(max-width: 819px)');

// Escritorio: la línea se llena mientras su altura pasa del 80 % al 40 % de la ventana.
const DESDE = 0.8;
const HASTA = 0.4;
// Celular: la punta de la línea va al 60 % de la ventana.
const PUNTA = 0.6;

/** Distancia (sin transforms) de un elemento a un ancestro posicionado, en un eje. */
function distancia(el, ancestro, eje) {
  let total = 0;
  for (let n = el; n && n !== ancestro; n = n.offsetParent) total += n[eje];
  return total;
}

function prepararProceso(proceso) {
  const linea = proceso.querySelector('.proceso__linea');
  const relleno = linea.querySelector('i');
  const pasos = [...proceso.querySelectorAll('.paso')];
  let m = null;
  let ultimo = -1;

  const medir = () => {
    const vertical = celular.matches;
    const eje = vertical ? 'offsetTop' : 'offsetLeft';
    const inicio = linea[eje];
    const largo = vertical ? linea.offsetHeight : linea.offsetWidth;
    const umbrales = pasos.map((paso) => {
      const num = paso.querySelector('.paso__num');
      const centro = distancia(num, proceso, eje) + (vertical ? num.offsetHeight : num.offsetWidth) / 2;
      return Math.max(0, (centro - inicio) / largo);
    });
    m = {
      vertical,
      lineaArriba: proceso.getBoundingClientRect().top + window.scrollY + linea.offsetTop,
      largo,
      umbrales,
    };
    ultimo = -1;
  };

  const actualizar = (y) => {
    if (!m) return; // todavía sin la primera medición
    const alto = window.innerHeight;
    const arriba = m.lineaArriba - y; // posición de la línea en la ventana
    let p = m.vertical
      ? (alto * PUNTA - arriba) / m.largo
      : (alto * DESDE - arriba) / (alto * (DESDE - HASTA));
    p = Math.round(Math.min(1, Math.max(0, p)) * 1000) / 1000;
    if (p === ultimo) return;
    ultimo = p;
    relleno.style.transform = m.vertical ? `scaleY(${p})` : `scaleX(${p})`;
    pasos.forEach((paso, i) => paso.classList.toggle('pr-encendido', p > 0 && p >= m.umbrales[i] - 0.001));
  };

  // La primera medición llega con la primera notificación del ResizeObserver:
  // ocurre justo después del layout y antes de pintar, así que leer posiciones
  // ahí no fuerza un reflow durante la carga. Después re-mide si cambia el
  // tamaño de la página (fuentes, giro, ancho).
  new ResizeObserver(() => {
    medir();
    actualizar(window.scrollY);
    proceso.classList.add('pr-listo');
  }).observe(document.body);
  celular.addEventListener('change', () => { medir(); actualizar(window.scrollY); });

  // Solo escucha el scroll mientras está cerca de la vista: se activa media
  // ventana antes de entrar, así el primer cuadro visible ya está al día.
  let soltar = null;
  mientrasVisible(proceso, (visible) => {
    if (visible && !soltar) {
      relleno.style.willChange = 'transform';
      actualizar(window.scrollY);
      soltar = alHacerScroll(actualizar);
    } else if (!visible) {
      soltar?.();
      soltar = null;
      actualizar(window.scrollY); // deja el estado correcto al salir (lleno o vacío)
      relleno.style.willChange = '';
    }
  }, { rootMargin: '50% 0px', threshold: 0 });
}

export function iniciar(procesos) {
  // Con menos movimiento queda como el estilo base: línea llena y pasos encendidos.
  if (reducedMotion) return;
  procesos.forEach(prepararProceso);
}
