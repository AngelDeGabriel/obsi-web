// Hero · "del papel a la app". Peso: media (clip-path una sola vez).
//
// Secuencia:
//   1. Una hoja de revisión escrita a mano tapa el tablero de Gaya.
//   2. 700 ms después de que termina la entrada del hero (y con la escena a la
//      vista), una línea de luz baja y la hoja se recorta con clip-path inset de
//      arriba a abajo (800 ms, --t-larga): la hoja se va en 1.5 s. Si el usuario
//      hace scroll antes, se va en ese momento.
//      Con la animación "particulas" (clase pa-particulas) la hoja solo se
//      funde en 200 ms y las partículas la deshacen. En ambos casos avisa con el
//      evento "papel:deshacer" y data-papel="deshecha".
//   3. Con el tablero a la vista: la dona se dibuja (3 segmentos escalonados),
//      las barras crecen (scaleX, 80 ms entre ellas) y la cifra cuenta (800 ms).
// Celular o modoLite: sin línea ni clip-path, solo fundido de la hoja.
// prefers-reduced-motion: tablero en su estado final, sin hoja.
//
// Se pone data-anim="papel-app" en .escena-hero. La hoja la crea este módulo
// (es decorativa, aria-hidden). Si la escena está dentro de una sección con
// data-anim="hero-entrada", espera su evento "hero:pantalla-lista".
// --lentitud (CSS, 1 por omisión) multiplica todos los tiempos: lo usa la demo.

import { alAparecer, alHacerScroll, contar, modoLite, preparar, reducedMotion, trasPrimerPintado } from './util.js';

const ESPERA_HOJA = 700;     // ms que la hoja se ve antes del escaneo
const ESCANEO = 800;         // igual que --pa-escaneo en el CSS (--t-larga)
const SCROLL_ANTES = 40;     // px de scroll que quitan la hoja antes de tiempo
const TABLERO = 1250;        // dona: 800 ms + 450 ms del último segmento
const ESPERA_MAX_HERO = 4000; // si la entrada del hero nunca avisa, arranca igual

// Datos de ejemplo, igual que el tablero.
const HOJA = {
  titulo: 'Revisión lote 0427',
  filas: [
    ['Muestra 1', 'B ✓'],
    ['Muestra 2', 'B ✓'],
    ['Muestra 3', 'D ?'],
    ['Muestra 4', 'B ✓'],
    ['Muestra 5', 'E ✗'],
    ['Muestra 6', '…'],
  ],
};

// ✓ y ✗ van como trazos SVG: ninguna fuente de la página trae esos símbolos y
// buscarlos en el sistema costaba una tarea larga al cargar (35 ms; 140 ms con
// CPU lenta). Mismo ancho que el carácter y color de la tinta (currentColor).
const MARCAS = {
  '✓': '<svg class="papel__marca papel__marca--si" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.6 8.6 3.9 6.9 6.4 10.3 14-1.2 15.9.4 6.7 14.6Z"/></svg>',
  '✗': '<svg class="papel__marca papel__marca--no" viewBox="0 0 12 16" aria-hidden="true"><path d="M2.2 2.6 10.4 14.6M10 2.4 2.4 14.8" fill="none" stroke="currentColor" stroke-linecap="round"/></svg>',
};
const conMarcas = (texto) => texto.replace(/[✓✗]/g, (c) => MARCAS[c]);

const estados = new WeakMap();

const lentitud = (escena) =>
  parseFloat(getComputedStyle(escena).getPropertyValue('--lentitud')) || 1;

function estado(escena) {
  if (!estados.has(escena)) estados.set(escena, { relojes: [], terminarConteo: null, final: null, generacion: 0, reproducida: false, dejarScroll: null });
  return estados.get(escena);
}

function despues(escena, ms, fn) {
  estado(escena).relojes.push(setTimeout(fn, ms * lentitud(escena)));
}

function crearHoja(escena) {
  if (escena.querySelector('.papel-capa')) return;
  const filas = HOJA.filas.map(([a, b]) => `<li><span>${a}</span><span>${conMarcas(b)}</span></li>`).join('');
  escena.insertAdjacentHTML('beforeend', `
    <div class="papel-capa" aria-hidden="true">
      <div class="papel">
        <p class="papel__titulo">${HOJA.titulo}</p>
        <ol class="papel__filas">${filas}</ol>
      </div>
      <div class="escaneo"></div>
    </div>`);
}

/** Estado inicial: hoja encima, tablero vacío y cifra en 0. */
function prepararEscena(escena) {
  const e = estado(escena);
  const cifra = escena.querySelector('.dona__centro .cifra');
  e.final ??= cifra.textContent.trim();
  cifra.textContent = '0';
  escena.classList.toggle('pa-lite', modoLite);
  escena.classList.remove('pa-escaneo', 'pa-tablero', 'pa-fin');
  escena.classList.add('pa-preparado');
}

/** Cierre (también de seguridad): todo en su estado final. */
function terminar(escena) {
  const e = estado(escena);
  e.terminarConteo?.();
  const cifra = escena.querySelector('.dona__centro .cifra');
  if (e.final && cifra.textContent !== e.final) cifra.textContent = e.final;
  escena.classList.add('pa-escaneo', 'pa-tablero', 'pa-fin');
  for (const id of e.relojes) clearTimeout(id);
  e.relojes = [];
}

function mostrarTablero(escena) {
  const e = estado(escena);
  const L = lentitud(escena);
  for (const barra of escena.querySelectorAll('.barras__pista i')) preparar(barra, 'transform', 1200 * L);
  escena.classList.add('pa-tablero');
  e.terminarConteo = contar(escena.querySelector('.dona__centro .cifra'), Number(e.final), 800 * L);
  despues(escena, TABLERO + 100, () => terminar(escena));
}

/** Reproduce el escaneo y la entrada del tablero (la escena ya está preparada). */
export function reproducir(escena) {
  if (reducedMotion) return;
  const e = estado(escena);
  if (e.reproducida) return;
  e.reproducida = true;
  e.dejarScroll?.();
  e.dejarScroll = null;
  const L = lentitud(escena);
  const papel = escena.querySelector('.papel');
  const lite = escena.classList.contains('pa-lite');

  preparar(papel, lite ? 'opacity' : 'clip-path', (ESCANEO + 400) * L);
  if (!lite) preparar(escena.querySelector('.escaneo'), 'transform', (ESCANEO + 400) * L);

  let listo = false;
  const alVerseTablero = (ev) => {
    if (ev && (ev.target !== papel || !['clip-path', 'opacity'].includes(ev.propertyName))) return;
    if (listo) return;
    listo = true;
    papel.removeEventListener('transitionend', alVerseTablero);
    mostrarTablero(escena);
  };
  papel.addEventListener('transitionend', alVerseTablero);
  despues(escena, ESCANEO + 150, alVerseTablero);                        // si transitionend no llega
  despues(escena, ESCANEO + TABLERO + 800, () => terminar(escena));      // cierre de seguridad

  escena.classList.add('pa-escaneo');
  escena.dataset.papel = 'deshecha';
  escena.dispatchEvent(new CustomEvent('papel:deshacer', { bubbles: true }));
}

/** Espera a que la entrada del hero termine y la escena esté a la vista. */
function programar(escena) {
  // Si se repite a medio camino, la espera anterior ya no debe disparar nada.
  const gen = ++estado(escena).generacion;
  const hero = escena.closest('[data-anim~="hero-entrada"]');
  const entradaLista = new Promise((listo) => {
    if (!hero) return trasPrimerPintado(listo);
    if (hero.dataset.heroPantalla === 'lista') return listo();
    hero.addEventListener('hero:pantalla-lista', () => listo(), { once: true });
    setTimeout(listo, ESPERA_MAX_HERO);
  });
  const aLaVista = new Promise((listo) => alAparecer(escena, listo, { threshold: 0.5 }));

  Promise.all([entradaLista, aLaVista]).then(() => {
    if (gen !== estado(escena).generacion) return;
    despues(escena, ESPERA_HOJA, () => reproducir(escena));
  });

  // Si el usuario baja antes, la hoja se va en ese momento.
  const e = estado(escena);
  e.dejarScroll?.();
  e.dejarScroll = alHacerScroll((y) => {
    if (y > SCROLL_ANTES && gen === estado(escena).generacion) reproducir(escena);
  });
}

/** Para la demo: vuelve al estado inicial y espera de nuevo su turno. */
export function repetir(escena) {
  if (reducedMotion) return;
  const e = estado(escena);
  for (const id of e.relojes) clearTimeout(id);
  e.relojes = [];
  e.terminarConteo?.();
  e.reproducida = false;
  delete escena.dataset.papel;
  // Sin transiciones mientras se regresa al inicio.
  escena.classList.add('pa-reinicio');
  prepararEscena(escena);
  void escena.offsetWidth;
  escena.classList.remove('pa-reinicio');
  programar(escena);
}

export function iniciar(escenas) {
  for (const escena of escenas) {
    if (reducedMotion) {
      escena.classList.add('pa-fin');
      continue;
    }
    crearHoja(escena);
    prepararEscena(escena);
    programar(escena);
  }
}
