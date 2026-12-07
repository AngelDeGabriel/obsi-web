// Equipo · la tarjeta se inclina un poco siguiendo el puntero (máx. 5°).
// Peso: ligera (un transform por cuadro, con el bucle único de rAF).
// Solo con (hover: hover) and (pointer: fine) y ratón; en táctil la tarjeta queda quieta.
// La tarjeta no lleva otro transform: aparecer va en su contenedor .persona-marco.
//
// Se pone data-anim="tilt" en la tarjeta.

import { enCadaCuadro, reducedMotion } from './util.js';

const MAX = 5;            // grados
const PERSPECTIVA = 900;  // px
const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)');

function prepararTarjeta(tarjeta) {
  const marco = tarjeta.parentElement; // sin transform propio: medidas estables
  let activa = false;
  let rx = 0;
  let ry = 0;
  let pendiente = false;

  const escribir = () => {
    pendiente = false;
    if (activa) tarjeta.style.transform = `perspective(${PERSPECTIVA}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    return false; // una sola escritura por cuadro
  };

  tarjeta.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !punteroFino.matches) return;
    activa = true;
    tarjeta.style.willChange = 'transform';
    tarjeta.classList.add('tl-activa');
  });

  tarjeta.addEventListener('pointermove', (e) => {
    if (!activa) return;
    const caja = marco.getBoundingClientRect();
    const x = (e.clientX - caja.left) / caja.width - 0.5;  // -0.5 … 0.5
    const y = (e.clientY - caja.top) / caja.height - 0.5;
    ry = +(x * 2 * MAX).toFixed(2);
    rx = +(-y * 2 * MAX).toFixed(2);
    if (!pendiente) { pendiente = true; enCadaCuadro(escribir); }
  });

  tarjeta.addEventListener('pointerleave', () => {
    if (!activa) return;
    activa = false;
    tarjeta.classList.remove('tl-activa');
    tarjeta.style.transform = ''; // regresa a plano con la transición del CSS
    const limpiar = (ev) => {
      if (ev.target !== tarjeta || ev.propertyName !== 'transform') return;
      tarjeta.removeEventListener('transitionend', limpiar);
      if (!activa) tarjeta.style.willChange = '';
    };
    tarjeta.addEventListener('transitionend', limpiar);
  });
}

export function iniciar(tarjetas) {
  if (reducedMotion) return;
  tarjetas.forEach(prepararTarjeta);
}
