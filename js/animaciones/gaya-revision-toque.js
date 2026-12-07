// Gaya · Toque en B (pantalla Revisión) · media
// Un dedo (círculo semitransparente) viaja a B y la toca: B se hunde, se marca
// con borde y palomita, D y E se apagan; luego el panel sale a la izquierda,
// entra uno limpio y "muestra 12" pasa a "muestra 13". Solo transform y
// opacity (más el trazo de la palomita). Una sola vez por visita.
//
// Se pone data-anim="gaya-revision-toque" en la pantalla Revisión y
// data-rt-paso en el paso del texto que la dispara ("Una app táctil").
// Cuándo arranca:
//   · Escritorio con gaya-sticky: cuando ese paso es el actual (.gs-actual,
//     lo pone gaya-sticky) y la tableta está a la vista.
//   · Celular (o sin sticky): cuando la pantalla entra a la vista por encima
//     de la barra fija de WhatsApp y ya terminó su "aparecer".
// Si la pantalla deja de estar activa a medio camino (otra pantalla de
// gaya-sticky la reemplaza, o su centro sale de la vista), salta en ese mismo
// cuadro al estado final, sin dedo, sin paneles encimados y sin transiciones
// a medias. Al regresar se ve ya terminada.
// El panel limpio, el dedo y la marca los crea este módulo: sin JS, con menos
// movimiento o si falla, la pantalla queda como en el HTML.

import { alAparecer, enCadaCuadro, esCelular, mientrasVisible, preparar, reducedMotion, trasPrimerPintado } from './util.js';

// Tiempos de la demo aprobada (ms desde que arranca).
const SECUENCIA = [
  [0, 'rt-entra'],     // aparece el dedo
  [350, 'rt-viaja'],   // viaja a B
  [1100, 'rt-toca'],   // B se hunde
  [1240, 'rt-marca'],  // borde, palomita y onda; D y E se apagan
  [1700, 'rt-suelta'], // el dedo se va
  [2000, 'rt-cambia'], // panel limpio y siguiente muestra
];
const TOTAL = 2700;

function construir(pantalla) {
  const estados = pantalla.querySelector('.gaya-estados');
  const etiqueta = pantalla.querySelector('.gaya__barra-sup span');
  const b = estados?.querySelector('.est-b');
  if (!estados || !etiqueta || !b) return null;

  // Carril: el panel actual y uno limpio en la misma celda.
  const carril = document.createElement('div');
  carril.className = 'rt-carril';
  const limpio = estados.cloneNode(true);
  limpio.classList.add('rt-limpio');
  limpio.setAttribute('aria-hidden', 'true');
  estados.classList.add('rt-actual');
  estados.before(carril);
  carril.append(estados, limpio);

  b.insertAdjacentHTML('beforeend',
    '<span class="rt-aro"></span>' +
    '<span class="rt-sel"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>');

  // "Lote 0427, muestra 12" → la siguiente muestra.
  const texto = etiqueta.textContent.trim();
  etiqueta.classList.add('rt-etiqueta');
  etiqueta.textContent = '';
  const t1 = document.createElement('span');
  const t2 = document.createElement('span');
  t1.className = 'rt-t1';
  t2.className = 'rt-t2';
  t2.setAttribute('aria-hidden', 'true');
  t1.textContent = texto;
  t2.textContent = texto.replace(/(\d+)$/, (n) => String(Number(n) + 1));
  etiqueta.append(t1, t2);

  pantalla.insertAdjacentHTML('beforeend', '<span class="rt-dedo" aria-hidden="true"><span class="rt-onda"></span><span class="rt-yema"></span></span>');
  pantalla.classList.add('rt-preparado');
  return { b, dedo: pantalla.querySelector('.rt-dedo'), actual: estados, limpio };
}

function prepararPantalla(pantalla) {
  const caso = pantalla.closest('.caso');
  const paso = caso?.querySelector('[data-rt-paso]');
  const partes = construir(pantalla);
  if (!partes) return;

  const lento = parseFloat(getComputedStyle(pantalla).getPropertyValue('--lentitud')) || 1;
  let estado = 'espera'; // espera → corriendo → fin
  let relojes = [];

  const poner = (clase) => {
    if (clase === 'rt-marca') pantalla.classList.remove('rt-toca');
    pantalla.classList.add(clase);
  };

  const terminar = () => {
    estado = 'fin';
    pantalla.classList.add('rt-fin');
  };

  // Al final de golpe (la pantalla dejó de verse a medio camino).
  const terminarYa = () => {
    if (estado !== 'corriendo') return;
    relojes.forEach(clearTimeout);
    pantalla.classList.add('rt-instante');
    ['rt-entra', 'rt-viaja', 'rt-marca', 'rt-suelta', 'rt-cambia'].forEach(poner);
    terminar();
    let cuadros = 0;
    enCadaCuadro(() => {
      if (++cuadros < 2) return true; // deja pintar el final sin transición
      pantalla.classList.remove('rt-instante');
      return false;
    });
  };

  const arrancar = () => {
    if (estado !== 'espera') return;
    estado = 'corriendo';
    // Una sola lectura de posiciones: de dónde sale el dedo y dónde está B.
    const r = pantalla.getBoundingClientRect();
    const rb = partes.b.getBoundingClientRect();
    const lado = partes.dedo.offsetWidth;
    const px = (v) => `${Math.round(v)}px`;
    pantalla.style.setProperty('--rt-x0', px(r.width * 0.62));
    pantalla.style.setProperty('--rt-y0', px(r.height * 0.82));
    pantalla.style.setProperty('--rt-x1', px(rb.left - r.left + rb.width / 2 - lado / 2));
    pantalla.style.setProperty('--rt-y1', px(rb.top - r.top + rb.height / 2 - lado / 2));
    preparar(partes.dedo, 'transform, opacity', TOTAL * lento);
    relojes = SECUENCIA.map(([t, clase]) => setTimeout(() => {
      if (clase === 'rt-cambia') {
        preparar(partes.actual, 'transform, opacity', 900 * lento);
        preparar(partes.limpio, 'transform, opacity', 900 * lento);
      }
      poner(clase);
    }, t * lento));
    relojes.push(setTimeout(terminar, TOTAL * lento));
  };

  const conSticky = () => !esCelular() && caso?.matches('[data-anim~="gaya-sticky"]') && paso;

  if (conSticky()) {
    // Escritorio: corre mientras la pantalla Revisión es la activa (gaya-sticky
    // la muestra y el centro de la tableta está a la vista).
    const visor = caso.querySelector('.caso__dispositivo');
    const cubierta = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-media')) || 500;
    const enRevision = () => !caso.dataset.gsPantalla || caso.dataset.gsPantalla === '0';
    let visorActivo = false;
    let descubierta = enRevision(); // ya no tiene encima otra pantalla a medio fundido
    let reloj = 0;
    const revisar = () => {
      const activa = enRevision();
      if (!activa) {
        clearTimeout(reloj);
        reloj = 0;
        descubierta = false;
      } else if (!descubierta && !reloj) {
        // Al volver de otra pantalla, esa pantalla se desvanece encima:
        // arranca cuando ya no la tapa (si la tableta no se veía, fue instantáneo).
        if (!visorActivo) descubierta = true;
        else reloj = setTimeout(() => { reloj = 0; descubierta = true; revisar(); }, cubierta * lento);
      }
      if (estado === 'corriendo' && (!activa || !visorActivo)) return terminarYa();
      if (estado === 'espera' && activa && descubierta && visorActivo && paso.classList.contains('gs-actual')) arrancar();
    };
    new MutationObserver(revisar).observe(paso, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(revisar).observe(caso, { attributes: true, attributeFilter: ['data-gs-pantalla'] });
    vigilarCentro(visor, 0, (v) => { visorActivo = v; revisar(); });
    return;
  }

  // Celular: arranca cuando la pantalla se vio casi entera sobre la barra fija,
  // ya terminó su "aparecer" y sigue activa (su centro a la vista). Si al
  // terminar el "aparecer" ya se fue (scroll rápido), espera a que vuelva.
  const marco = pantalla.closest('.caso__marco');
  const aparecerListo = () => !marco?.matches('[data-anim~="aparecer"]') || marco.classList.contains('ap-fin');
  const BARRA = 96;
  // Casi entera a la vista; si es más alta que el espacio libre, lo que quepa.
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

// Avisa fn(activo) cuando el centro del elemento entra o sale de la parte
// visible de la ventana (descontando abajo `barra` px). Con mientrasVisible y
// un margen de medio elemento: el elemento cruza esa franja solo si su centro
// está dentro de la ventana.
function vigilarCentro(el, barra, fn) {
  const libre = window.innerHeight - barra;
  const medio = Math.max(0, Math.min(el.offsetHeight / 2, libre / 2 - 1));
  return mientrasVisible(el, fn, { rootMargin: `-${Math.round(medio)}px 0px -${Math.round(medio + barra)}px 0px`, threshold: 0 });
}

export function iniciar(pantallas) {
  if (reducedMotion) return;
  trasPrimerPintado(() => pantallas.forEach(prepararPantalla));
}
