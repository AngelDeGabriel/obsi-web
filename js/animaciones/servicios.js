// Servicios · mini-escena por tarjeta. Peso: ligera (transform + opacity).
//   Apps móviles: la notificación baja y el teléfono vibra.
//   Sistemas web: las filas se llenan.
//   Automatización: el archivo viaja de una caja a otra.
// Escritorio (puntero fino): al pasar el cursor o con foco de teclado.
// Táctil: una vez al aparecer y cada vez que se toca la tarjeta.
// En reposo la escena muestra su estado final; la animación lleva hasta él.
//
// Se pone data-anim="servicios" en la tarjeta; dentro busca .mini-escena.

import { alAparecer, esTactil, preparar, reducedMotion } from './util.js';

const ESPERA_APARECER = 500; // deja llegar la tarjeta (aparecer) antes de la escena

function reproducir(tarjeta) {
  if (tarjeta.classList.contains('sv-play')) return; // no se encima consigo misma
  const escena = tarjeta.querySelector('.mini-escena');

  tarjeta.classList.add('sv-play');
  const animaciones = escena.getAnimations({ subtree: true });
  // will-change solo en las piezas que se mueven, antes del primer cuadro de la animación.
  for (const a of animaciones) preparar(a.effect.target, 'transform, opacity', 1500);
  const fin = () => tarjeta.classList.remove('sv-play');
  if (!animaciones.length) return fin();
  Promise.all(animaciones.map((a) => a.finished)).then(fin, fin);
}

export function iniciar(tarjetas) {
  if (reducedMotion) return;

  for (const tarjeta of tarjetas) {
    // Tocar o hacer clic en la tarjeta (no en su enlace) la repite.
    tarjeta.addEventListener('click', (e) => {
      if (!e.target.closest('a')) reproducir(tarjeta);
    });

    if (esTactil) {
      alAparecer(tarjeta, () => setTimeout(() => reproducir(tarjeta), ESPERA_APARECER), { threshold: 0.6 });
    } else {
      tarjeta.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') reproducir(tarjeta); });
      tarjeta.addEventListener('focusin', () => reproducir(tarjeta));
    }
  }
}
