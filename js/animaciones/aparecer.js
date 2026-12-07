// Aparición al hacer scroll: opacity + translateY(18px), una sola vez por elemento.
// Peso: ligera. Usa alAparecer (IntersectionObserver compartido + unobserve).
//
// Escalonado de 80 ms entre hermanos del mismo contenedor que aparecen en la
// misma tanda (mismo cuadro). Uno que aparece solo, más tarde, no espera.
// Al terminar, el elemento recibe .ap-fin: se quitan la transición propia y
// will-change, y vuelven las transiciones normales del elemento (botones, etc.).

import { alAparecer, enCadaCuadro, preparar, reducedMotion, trasPrimerPintado } from './util.js';

const PASO = 80;     // ms entre hermanos
const DURACION = 500; // igual que --t-media

let tanda = [];

function terminar(el) {
  el.classList.add('ap-fin');
  el.style.removeProperty('--ap-retraso');
}

function mostrar(el, retraso) {
  if (retraso) el.style.setProperty('--ap-retraso', `${retraso}ms`);
  preparar(el, 'transform, opacity', DURACION + retraso + 300);

  const alTerminar = (e) => {
    if (e.target !== el || e.propertyName !== 'opacity') return;
    el.removeEventListener('transitionend', alTerminar);
    clearTimeout(seguro);
    terminar(el);
  };
  el.addEventListener('transitionend', alTerminar);
  const seguro = setTimeout(() => {
    el.removeEventListener('transitionend', alTerminar);
    terminar(el);
  }, DURACION + retraso + 300);

  el.classList.add('ap-visible');
}

function vaciarTanda() {
  const porPadre = new Map();
  for (const el of tanda) {
    if (!porPadre.has(el.parentElement)) porPadre.set(el.parentElement, []);
    porPadre.get(el.parentElement).push(el);
  }
  tanda = [];
  for (const grupo of porPadre.values()) {
    grupo.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    grupo.forEach((el, i) => mostrar(el, i * PASO));
  }
  return false; // tarea de un solo cuadro
}

function encolar(el) {
  if (!tanda.length) enCadaCuadro(vaciarTanda);
  tanda.push(el);
}

export function iniciar(elementos) {
  // Con menos movimiento el CSS ya los deja visibles: no hay nada que hacer.
  if (reducedMotion) return;
  trasPrimerPintado(() => {
    for (const el of elementos) alAparecer(el, encolar);
  });
}
