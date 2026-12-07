// Gaya · Tablero de Dirección: las 4 tarjetas entran con fundido y 12 px hacia
// arriba, 80 ms entre una y otra. Sin conteo ni anillo (eso ya lo hace el
// tablero del hero). Peso: ligera. Una sola vez por visita.
//
// Se pone data-anim="gaya-tablero-cifras" en la pantalla del tablero.
// Cuándo arranca (aquí solo se pone .tc-play; el escalonado vive en el CSS):
//   · Escritorio con gaya-sticky: cuando la tableta se ve y muestra el
//     tablero. Las tarjetas empiezan 200 ms después de que arranca el fundido
//     de la pantalla, para que se note el escalonado.
//   · Celular (o sin sticky): 200 ms después de que empieza el "aparecer" de
//     la pantalla (su propio fundido al entrar a la vista).
// Sin JS, con menos movimiento o si el módulo falla, el CSS no oculta nada.

import { alAparecer, esCelular, mientrasVisible, reducedMotion, trasPrimerPintado } from './util.js';

const ESPERA = 200; // ms tras el inicio del fundido de la pantalla

function prepararPantalla(pantalla) {
  const caso = pantalla.closest('.caso');
  const n = pantalla.dataset.pantalla;
  let hecho = false;

  const arrancar = (espera) => {
    if (hecho) return;
    hecho = true;
    pantalla.style.setProperty('--tc-espera', `${Math.max(0, Math.round(espera))}ms`);
    pantalla.classList.add('tc-play');
  };

  if (!esCelular() && caso?.matches('[data-anim~="gaya-sticky"]')) {
    // Escritorio: el fundido de la pantalla arranca cuando gaya-sticky cambia
    // data-gs-pantalla; si la tableta no se veía, el cambio fue instantáneo
    // y el fundido "empieza" al entrar a la vista.
    const visor = caso.querySelector('.caso__dispositivo');
    let visorVisible = false;
    const revisar = () => {
      if (!hecho && visorVisible && caso.dataset.gsPantalla === n) arrancar(ESPERA);
    };
    const mo = new MutationObserver(() => { revisar(); if (hecho) mo.disconnect(); });
    mo.observe(caso, { attributes: true, attributeFilter: ['data-gs-pantalla'] });
    const dejar = mientrasVisible(visor, (v) => { visorVisible = v; revisar(); if (hecho) { dejar?.(); mo.disconnect(); } });
    return;
  }

  // Celular (o sin sticky): la pantalla aparece con "aparecer"; las tarjetas
  // empiezan 200 ms después de que arranca ese fundido. Si no hay "aparecer"
  // (módulo caído), al entrar a la vista.
  const marco = pantalla.closest('.caso__marco');
  const conAparecer = () => marco?.matches('[data-anim~="aparecer"]');
  if (!conAparecer()) return alAparecer(pantalla, () => arrancar(0));
  if (marco.classList.contains('ap-visible')) return arrancar(marco.classList.contains('ap-fin') ? 0 : ESPERA);
  const mo = new MutationObserver(() => {
    if (conAparecer() && !marco.classList.contains('ap-visible')) return;
    mo.disconnect();
    if (conAparecer()) arrancar(ESPERA);
    else alAparecer(pantalla, () => arrancar(0));
  });
  mo.observe(marco, { attributes: true, attributeFilter: ['class', 'data-anim'] });
}

export function iniciar(pantallas) {
  if (reducedMotion) return;
  trasPrimerPintado(() => pantallas.forEach(prepararPantalla));
}
