// Navegación: fondo sólido al bajar (opacity del ::before ya pintado) y
// barra que se esconde al bajar y vuelve al subir (translateY).
// Peso: ligera. Usa el listener único de scroll de util.js.

import { alHacerScroll, preparar, reducedMotion } from './util.js';

const UMBRAL_SOLIDO = 16;   // px bajados para pintar el fondo
const UMBRAL_OCULTAR = 160; // no se esconde mientras sigue cerca del inicio
const TOLERANCIA = 6;       // ignora temblores pequeños del scroll

export function iniciar([nav]) {
  let ultimoY = window.scrollY;
  let solida = null;
  let oculta = false;
  let conFoco = false;

  const mostrarOcultar = (ocultar) => {
    if (ocultar === oculta) return;
    oculta = ocultar;
    preparar(nav, 'transform', 900);
    nav.classList.toggle('nav--oculta', ocultar);
  };

  const actualizar = (y) => {
    const s = y > UMBRAL_SOLIDO;
    if (s !== solida) {
      solida = s;
      nav.classList.toggle('nav--solida', s);
    }

    // Con menos movimiento la barra se queda fija: solo cambia el fondo.
    if (reducedMotion) return;

    const delta = y - ultimoY;
    if (Math.abs(delta) < TOLERANCIA) return;
    ultimoY = y;
    mostrarOcultar(delta > 0 && y > UMBRAL_OCULTAR && !conFoco);
  };

  // Si alguien navega con teclado dentro de la barra, nunca se esconde.
  nav.addEventListener('focusin', () => { conFoco = true; mostrarOcultar(false); });
  nav.addEventListener('focusout', (e) => { conFoco = nav.contains(e.relatedTarget); });

  actualizar(window.scrollY);
  alHacerScroll(actualizar);
}
