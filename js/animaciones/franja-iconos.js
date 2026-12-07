// Franja: los íconos se trazan como a mano, uno tras otro, y el texto entra
// con un fundido. Peso: ligera (3 SVG chicos, corre una sola vez).
//
// Todo el escalonado vive en el CSS: aquí solo se pone .fi-play cuando la
// franja aparece. Sin JS, con menos movimiento o si este módulo falla, el CSS
// no oculta nada y la franja se ve completa desde el inicio.

import { alAparecer, reducedMotion, trasPrimerPintado } from './util.js';

// Arranca con casi toda la franja a la vista y por encima de la barra fija de
// WhatsApp del celular (96 px abajo), para que ningún ícono se trace tapado.
const OPCIONES = { rootMargin: '0px 0px -96px 0px', threshold: 0.8 };

export function iniciar(elementos) {
  if (reducedMotion) return;
  trasPrimerPintado(() => {
    for (const el of elementos) alAparecer(el, () => el.classList.add('fi-play'), OPCIONES);
  });
}
