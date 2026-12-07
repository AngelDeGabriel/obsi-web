// Cierre · la burbuja de WhatsApp se "escribe" sola: tres puntitos y luego el
// texto letra por letra. Una sola vez.
// Peso: ligera. Cada letra solo cambia opacity (el texto ocupa su lugar desde
// el inicio: nada se recorre); los puntitos rebotan con transform.
// El botón de WhatsApp no depende de esto: entra con "aparecer" y funciona
// desde el primer momento. El chat es decorativo (aria-hidden).
//
// Se pone data-anim="chat-cierre" en .chat (junto con "aparecer", que mueve
// .chat; esta animación solo toca lo de adentro).

import { alAparecer, enCadaCuadro, reducedMotion } from './util.js';

const PUNTOS = 800 + 2 * 80; // = --t-larga: dos rebotes, más el desfase del último puntito
const ESCRITURA = 1600;      // = 2 × --t-larga
const PESO_COMA = 6;         // tras una coma, pausa como de 6 letras

/** Envuelve cada palabra (sin cortes) y cada letra dentro. Devuelve las letras. */
function partir(contenedor) {
  const palabras = contenedor.textContent.trim().split(/\s+/);
  const frag = document.createDocumentFragment();
  const letras = [];
  palabras.forEach((palabra, i) => {
    if (i) frag.append(' ');
    const sp = document.createElement('span');
    sp.className = 'cc-palabra';
    for (const c of Array.from(palabra)) {
      const l = document.createElement('span');
      l.className = 'cc-letra';
      l.textContent = c;
      sp.append(l);
      letras.push(l);
    }
    frag.append(sp);
  });
  contenedor.replaceChildren(frag);
  return letras;
}

function prepararChat(chat) {
  const burbuja = chat.querySelector('.chat__burbuja');
  const texto = chat.querySelector('.chat__texto');
  if (!burbuja || !texto) return;

  const letras = partir(texto);
  // Ritmo: cada letra pesa 1; después de una coma, PESO_COMA.
  const pesos = letras.map((l, i) => (i && letras[i - 1].textContent === ',' ? PESO_COMA : 1));
  const acumulado = [];
  pesos.reduce((s, p, i) => (acumulado[i] = s + p), 0);
  const total = acumulado.at(-1);

  const puntos = document.createElement('span');
  puntos.className = 'cc-puntos';
  puntos.innerHTML = '<i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i>';
  burbuja.append(puntos);
  chat.classList.add('cc-preparado');

  let hecho = false;
  let seguro = 0;
  const terminar = () => {
    if (hecho) return;
    hecho = true;
    clearTimeout(seguro);
    chat.classList.remove('cc-preparado', 'cc-escribiendo');
    chat.classList.add('cc-fin');
    puntos.remove();
    for (const l of letras) l.classList.remove('cc-ve');
  };

  const arrancar = () => {
    chat.classList.add('cc-escribiendo');
    let inicio = 0;
    let mostradas = 0;
    enCadaCuadro((t) => {
      if (hecho) return false;
      if (!inicio) inicio = t;
      const pasado = t - inicio;
      if (pasado < PUNTOS) return true;
      chat.classList.remove('cc-escribiendo');   // los puntitos se funden
      const meta = Math.min(1, (pasado - PUNTOS) / ESCRITURA) * total;
      while (mostradas < letras.length && acumulado[mostradas] <= meta) {
        letras[mostradas++].classList.add('cc-ve');
      }
      if (mostradas < letras.length) return true;
      terminar();
      return false;
    });
    // Si la pestaña se oculta, el bucle se pausa: igual queda el texto completo.
    seguro = setTimeout(terminar, PUNTOS + ESCRITURA + 600);
  };

  // Empieza cuando el botón de WhatsApp (debajo del chat) ya se ve casi
  // completo y por encima de la barra fija del celular (unos 96 px abajo):
  // así la acción principal está a la vista mientras el chat "escribe".
  const boton = chat.parentElement.querySelector('.boton--wa') || chat;
  alAparecer(boton, arrancar, { rootMargin: '0px 0px -96px 0px', threshold: 0.9 });
}

export function iniciar(chats) {
  // Con menos movimiento el texto queda completo desde el inicio.
  if (reducedMotion) return;
  chats.forEach(prepararChat);
}
