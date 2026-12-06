// Hero · entrada en capas.
// El título sube palabra por palabra desde una máscara (45 ms entre palabras);
// luego entran el subtítulo, los botones y la pantalla.
// Arranca tras el primer pintado (doble requestAnimationFrame). Peso: ligera.
//
// Se pone data-anim="hero-entrada" en la sección; dentro busca:
//   h1 · .hero__sub · .hero__acciones · .hero__pantalla
// Al terminar de entrar la pantalla, la sección recibe data-hero-pantalla="lista"
// y emite el evento "hero:pantalla-lista" (lo usa la animación papel-app).

import { preparar, reducedMotion, trasPrimerPintado } from './util.js';

function partirEnPalabras(h1) {
  const texto = h1.textContent.trim().replace(/\s+/g, ' ');
  const palabras = texto.split(' ');
  // El lector de pantalla lee la frase completa, no palabra por palabra.
  h1.setAttribute('aria-label', texto);
  h1.textContent = '';
  palabras.forEach((palabra, i) => {
    const mascara = document.createElement('span');
    mascara.className = 'he-palabra';
    mascara.setAttribute('aria-hidden', 'true');
    const interior = document.createElement('span');
    interior.textContent = palabra;
    interior.style.setProperty('--i', i);
    mascara.append(interior);
    h1.append(mascara);
    if (i < palabras.length - 1) h1.append(' ');
  });
  return palabras.length;
}

function avisarPantallaLista(seccion) {
  seccion.dataset.heroPantalla = 'lista';
  seccion.dispatchEvent(new CustomEvent('hero:pantalla-lista', { bubbles: true }));
}

function entrar(seccion) {
  const h1 = seccion.querySelector('h1');
  const capas = ['.hero__sub', '.hero__acciones', '.hero__pantalla']
    .map((sel) => seccion.querySelector(sel))
    .filter(Boolean);
  const pantalla = seccion.querySelector('.hero__pantalla');

  const n = partirEnPalabras(h1);
  seccion.style.setProperty('--he-n', n);
  seccion.classList.add('he-preparado');

  trasPrimerPintado(() => {
    if (!reducedMotion) {
      for (const el of [...h1.querySelectorAll('.he-palabra > span'), ...capas]) {
        preparar(el, 'transform, opacity', 3000);
      }
    }

    if (pantalla) {
      const alTerminar = (e) => {
        if (e.target !== pantalla || e.propertyName !== 'opacity') return;
        pantalla.removeEventListener('transitionend', alTerminar);
        clearTimeout(respaldo);
        avisarPantallaLista(seccion);
      };
      pantalla.addEventListener('transitionend', alTerminar);
      // Por si la transición no llega a dispararse (pestaña en segundo plano).
      const respaldo = setTimeout(() => {
        pantalla.removeEventListener('transitionend', alTerminar);
        avisarPantallaLista(seccion);
      }, 3000);
    }

    seccion.classList.add('he-activo');
  });
}

export function iniciar(secciones) {
  secciones.forEach(entrar);
}
