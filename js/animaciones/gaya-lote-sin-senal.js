// Gaya · Lote 0427: "Sin señal" → "Sincronizado" · ligera
// La línea verde baja mientras se llenan Recepción, Secado y Clasificado
// (270 ms entre cada uno); Clasificado late 3 veces con un halo dorado. El
// aviso cambia: "Sin señal…" → "Señal de vuelta: enviando…" (con barrita)
// → "Sincronizado…" con palomita. Solo transform y opacity (más el trazo de
// la palomita). Una sola vez por visita.
//
// Se pone data-anim="gaya-lote-sin-senal" en la pantalla del lote.
// Cuándo arranca:
//   · Escritorio con gaya-sticky: 200 ms después de que gaya-sticky empieza a
//     mostrar esta pantalla, con el centro de la tableta a la vista.
//   · Celular (o sin sticky): cuando la pantalla se vio casi entera sobre la
//     barra fija, ya terminó su "aparecer" y su centro sigue a la vista.
// Si deja de estar activa a medio camino (otra pantalla la reemplaza o su
// centro sale de la vista), salta en ese momento al estado final, sin
// transiciones a medias. Al regresar se ve terminada.
// Menos movimiento: estado final directo, con un fundido de 200 ms.
// Sin JS o si el módulo falla: la pantalla queda como en el HTML ("Sin señal").

import { alAparecer, enCadaCuadro, esCelular, mientrasVisible, reducedMotion, trasPrimerPintado } from './util.js';

// Tiempos de la demo aprobada (ms desde que arranca).
const SEÑAL = 1700;       // "Señal de vuelta: enviando…"
const SINCRONIZADO = 2800; // "Sincronizado…"
const TOTAL = 5200;        // el halo termina de latir (900 + 3 × 1400)
const ESPERA = 200;        // tras el inicio del fundido de la pantalla (escritorio)

const ICONOS = {
  sinSenal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M8.9 15.2a4.4 4.4 0 0 1 6.2 0M6.1 12.3a8.4 8.4 0 0 1 4-2.2M17.9 12.3a8 8 0 0 0-2-1.5M3.3 9.3a12.4 12.4 0 0 1 3.4-2.4M20.7 9.3A12.4 12.4 0 0 0 11 5.9"/></svg>',
  senal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.9 15.2a4.4 4.4 0 0 1 6.2 0M6.1 12.3a8.4 8.4 0 0 1 11.8 0M3.3 9.3a12.4 12.4 0 0 1 17.4 0"/></svg>',
  listo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ls-palomita" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

function construir(pantalla) {
  const historia = pantalla.querySelector('.gaya-historia');
  const aviso = pantalla.querySelector('.gaya-sin-senal');
  if (!historia || !aviso) return null;

  // Línea que baja sobre el riel y un punto que se llena en cada paso hecho
  // (<i> y no <span>: .gaya-historia span es el estilo de las fechas).
  historia.insertAdjacentHTML('afterbegin', '<i class="ls-linea" aria-hidden="true"></i>');
  [...historia.querySelectorAll('li:not(.futuro)')].forEach((li, i) => {
    li.style.setProperty('--ls-i', String(i));
    li.insertAdjacentHTML('afterbegin', '<i class="ls-punto" aria-hidden="true"></i>');
  });
  historia.querySelector('.ahora')?.insertAdjacentHTML('afterbegin', '<i class="ls-halo" aria-hidden="true"></i>');

  // Aviso: los tres mensajes en la misma celda y la barrita de envío.
  const texto = aviso.textContent.trim();
  const n = texto.match(/(\d+)\s+registros/)?.[1] ?? '';
  const registros = n ? `${n} registros` : 'los registros';
  aviso.textContent = '';
  const mensaje = (clase, icono, t, oculto) => {
    const s = document.createElement('span');
    s.className = `ls-msg ${clase}`;
    if (oculto) s.setAttribute('aria-hidden', 'true');
    s.innerHTML = icono;
    s.append(t);
    return s;
  };
  aviso.append(
    mensaje('ls-m1', ICONOS.sinSenal, texto, false),
    mensaje('ls-m2', ICONOS.senal, `Señal de vuelta: enviando ${registros}…`, true),
    mensaje('ls-m3', ICONOS.listo, `Sincronizado: ${registros} enviados`, true),
  );
  aviso.insertAdjacentHTML('beforeend', '<span class="ls-barra" aria-hidden="true"></span>');

  pantalla.classList.add('ls-preparado');
  return { historia };
}

// Hasta dónde baja la línea: al centro del punto de "Clasificado" (el actual).
function medirLinea(pantalla, historia) {
  const actual = historia.querySelector('.ahora .ls-punto') || [...historia.querySelectorAll('.ls-punto')].at(-1);
  if (!actual) return;
  const r = historia.getBoundingClientRect();
  const p = actual.getBoundingClientRect();
  if (!r.height) return;
  const k = Math.min(1, Math.max(0, (p.top + p.height / 2 - r.top) / r.height));
  pantalla.style.setProperty('--ls-k', k.toFixed(3));
}

// Avisa fn(activo) cuando el centro del elemento entra o sale de la parte
// visible de la ventana (descontando abajo `barra` px).
function vigilarCentro(el, barra, fn) {
  const libre = window.innerHeight - barra;
  const medio = Math.max(0, Math.min(el.offsetHeight / 2, libre / 2 - 1));
  return mientrasVisible(el, fn, { rootMargin: `-${Math.round(medio)}px 0px -${Math.round(medio + barra)}px 0px`, threshold: 0 });
}

function prepararPantalla(pantalla) {
  const caso = pantalla.closest('.caso');
  const partes = construir(pantalla);
  if (!partes) return;
  medirLinea(pantalla, partes.historia);

  const FINAL = ['ls-play', 'ls-s2', 'ls-s3', 'ls-fin'];
  if (reducedMotion) {
    // Estado final directo; el CSS lo funde en 200 ms (un cuadro después de
    // armarlo, para que el fundido tenga de dónde partir).
    let cuadros = 0;
    enCadaCuadro(() => {
      if (++cuadros < 2) return true;
      pantalla.classList.add(...FINAL);
      return false;
    });
    return;
  }

  const lento = parseFloat(getComputedStyle(pantalla).getPropertyValue('--lentitud')) || 1;
  let estado = 'espera'; // espera → corriendo → fin
  let relojes = [];

  const terminar = () => {
    estado = 'fin';
    pantalla.classList.add('ls-fin');
  };

  // Al final de golpe: la pantalla dejó de estar activa a medio camino.
  const terminarYa = () => {
    if (estado !== 'corriendo') return;
    relojes.forEach(clearTimeout);
    pantalla.classList.add('ls-instante', ...FINAL);
    terminar();
    let cuadros = 0;
    enCadaCuadro(() => {
      if (++cuadros < 2) return true; // deja pintar el final sin transición
      pantalla.classList.remove('ls-instante');
      return false;
    });
  };

  const arrancar = () => {
    if (estado !== 'espera') return;
    estado = 'corriendo';
    medirLinea(pantalla, partes.historia);
    pantalla.classList.add('ls-play');
    relojes = [
      setTimeout(() => pantalla.classList.add('ls-s2'), SEÑAL * lento),
      setTimeout(() => pantalla.classList.add('ls-s3'), SINCRONIZADO * lento),
      setTimeout(terminar, TOTAL * lento),
    ];
  };

  if (!esCelular() && caso?.matches('[data-anim~="gaya-sticky"]')) {
    // Escritorio: activa mientras gaya-sticky la muestra y la tableta se ve.
    const n = pantalla.dataset.pantalla;
    const visor = caso.querySelector('.caso__dispositivo');
    let visorActivo = false;
    let reloj = 0;
    const revisar = () => {
      const activa = caso.dataset.gsPantalla === n && visorActivo;
      if (estado === 'corriendo' && !activa) return terminarYa();
      if (estado !== 'espera') return;
      if (!activa) {
        clearTimeout(reloj);
        reloj = 0;
      } else if (!reloj) {
        reloj = setTimeout(() => { reloj = 0; arrancar(); }, ESPERA * lento);
      }
    };
    new MutationObserver(revisar).observe(caso, { attributes: true, attributeFilter: ['data-gs-pantalla'] });
    vigilarCentro(visor, 0, (v) => { visorActivo = v; revisar(); });
    return;
  }

  // Celular: casi entera sobre la barra, tras su "aparecer" y aún activa.
  const marco = pantalla.closest('.caso__marco');
  const aparecerListo = () => !marco?.matches('[data-anim~="aparecer"]') || marco.classList.contains('ap-fin');
  const BARRA = 96;
  const cabe = (window.innerHeight - BARRA) / (pantalla.offsetHeight || 1);
  const umbral = Math.round(Math.min(0.95, cabe * 0.95) * 100) / 100;
  let activa = false;
  let vista = false;
  const armar = () => alAparecer(pantalla, () => { vista = true; intentar(); }, { rootMargin: `0px 0px -${BARRA}px 0px`, threshold: umbral });
  const intentar = () => {
    if (estado !== 'espera' || !vista || !aparecerListo()) return;
    if (activa) return arrancar();
    vista = false;
    armar();
  };
  if (marco && !aparecerListo()) {
    const mo = new MutationObserver(() => { if (aparecerListo()) { mo.disconnect(); intentar(); } });
    mo.observe(marco, { attributes: true, attributeFilter: ['class', 'data-anim'] });
  }
  vigilarCentro(pantalla, BARRA, (v) => {
    activa = v;
    if (!v) terminarYa();
    else intentar();
  });
  armar();
}

export function iniciar(pantallas) {
  trasPrimerPintado(() => pantallas.forEach(prepararPantalla));
}
