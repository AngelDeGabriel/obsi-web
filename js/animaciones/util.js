// Utilidades compartidas por todas las animaciones.
// Regla: ninguna animación crea su propio listener de scroll ni su propio
// requestAnimationFrame; usan alHacerScroll() y enCadaCuadro() de aquí.

const consulta = (q) => window.matchMedia(q).matches;

/** El usuario pidió menos movimiento: solo fundidos de 200 ms, todo en estado final. */
export const reducedMotion = consulta('(prefers-reduced-motion: reduce)');

/** Pantalla táctil sin puntero fino: nada de :hover, se usa toque o aparición. */
export const esTactil = !consulta('(hover: hover) and (pointer: fine)');

/** Diseño de celular (mismo corte que css/estilos.css). */
export const esCelular = () => consulta('(max-width: 819px)');

/** Versión ligera de las animaciones medianas (celular o ahorro de datos). */
export const modoLite = reducedMotion || esCelular() || Boolean(navigator.connection?.saveData);

/* ---------- Bucle único de requestAnimationFrame ---------- */

const tareas = new Set();
let idCuadro = 0;

function cuadro(tiempo) {
  idCuadro = 0;
  for (const tarea of tareas) {
    // Una tarea que devuelve false se retira sola.
    if (tarea(tiempo) === false) tareas.delete(tarea);
  }
  if (tareas.size) idCuadro = requestAnimationFrame(cuadro);
}

/**
 * Ejecuta fn(tiempo) en cada cuadro hasta que devuelva false.
 * Todas las tareas comparten un solo requestAnimationFrame.
 * @returns {() => void} función para cancelar
 */
export function enCadaCuadro(fn) {
  tareas.add(fn);
  if (!idCuadro) idCuadro = requestAnimationFrame(cuadro);
  return () => tareas.delete(fn);
}

/**
 * Ejecuta fn después del primer pintado: espera first-contentful-paint
 * (si el navegador lo reporta) y luego un doble requestAnimationFrame.
 */
export function trasPrimerPintado(fn) {
  const dobleCuadro = () => requestAnimationFrame(() => requestAnimationFrame(fn));
  const esFcp = (e) => e.name === 'first-contentful-paint';
  const soportado = window.PerformanceObserver?.supportedEntryTypes?.includes('paint');
  if (!soportado || performance.getEntriesByType('paint').some(esFcp)) return dobleCuadro();

  let hecho = false;
  const listo = () => {
    if (hecho) return;
    hecho = true;
    po.disconnect();
    clearTimeout(tope);
    dobleCuadro();
  };
  const po = new PerformanceObserver((lista) => { if (lista.getEntries().some(esFcp)) listo(); });
  po.observe({ type: 'paint', buffered: true });
  const tope = setTimeout(listo, 1000);
}

/* ---------- Listener único de scroll ---------- */

const oyentesScroll = new Set();
let scrollPendiente = false;

function alScroll() {
  if (scrollPendiente) return;
  scrollPendiente = true;
  enCadaCuadro(() => {
    scrollPendiente = false;
    const y = window.scrollY;
    for (const fn of oyentesScroll) fn(y);
    return false;
  });
}

/**
 * Suscribe fn(scrollY) al único listener de scroll (agrupado por cuadro).
 * @returns {() => void} función para desuscribir
 */
export function alHacerScroll(fn) {
  if (!oyentesScroll.size) window.addEventListener('scroll', alScroll, { passive: true });
  oyentesScroll.add(fn);
  return () => {
    oyentesScroll.delete(fn);
    if (!oyentesScroll.size) window.removeEventListener('scroll', alScroll);
  };
}

/* ---------- Aparición (IntersectionObserver una sola vez) ---------- */

const observadores = new Map();

function observador(opciones) {
  const clave = JSON.stringify(opciones);
  if (!observadores.has(clave)) {
    const llamadas = new WeakMap();
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const fn = llamadas.get(e.target);
        llamadas.delete(e.target);
        fn?.(e.target);
      }
    }, opciones);
    observadores.set(clave, { io, llamadas });
  }
  return observadores.get(clave);
}

/**
 * Llama fn(el) la primera vez que el elemento entra en pantalla y deja de observarlo.
 * Los observadores se comparten entre llamadas con las mismas opciones.
 */
export function alAparecer(el, fn, opciones = { rootMargin: '0px 0px -10% 0px', threshold: 0 }) {
  const { io, llamadas } = observador(opciones);
  llamadas.set(el, fn);
  io.observe(el);
}

/**
 * Avisa fn(visible) cada vez que el elemento entra o sale de la pantalla
 * (a diferencia de alAparecer, sigue observando). Sirve para trabajar solo
 * mientras algo está a la vista.
 * @returns {() => void} función para dejar de observar
 */
export function mientrasVisible(el, fn, opciones = { rootMargin: '0px', threshold: 0 }) {
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) fn(e.isIntersecting, e.target);
  }, opciones);
  io.observe(el);
  return () => io.disconnect();
}

/* ---------- will-change solo mientras se anima ---------- */

/**
 * Pone will-change justo antes de animar y lo quita al terminar
 * (transitionend/animationend del propio elemento, o tras `respaldoMs`).
 */
export function preparar(el, propiedades = 'transform, opacity', respaldoMs = 1200) {
  el.style.willChange = propiedades;
  let hecho = false;
  const limpiar = (e) => {
    if (hecho || (e && e.target !== el)) return;
    hecho = true;
    el.style.willChange = '';
    el.removeEventListener('transitionend', limpiar);
    el.removeEventListener('animationend', limpiar);
    clearTimeout(t);
  };
  el.addEventListener('transitionend', limpiar);
  el.addEventListener('animationend', limpiar);
  const t = setTimeout(limpiar, respaldoMs);
  return limpiar;
}

/* ---------- Contador (count-up) ---------- */

const salida = (x) => 1 - Math.pow(1 - x, 3);

/**
 * Cuenta de 0 a `hasta` en `duracion` ms usando el bucle único.
 * Mientras cuenta, el número queda aria-hidden; al terminar se restaura.
 * Solo escribe el texto cuando cambia. Seguro: a duracion + 150 ms deja el
 * valor final exacto aunque el bucle se haya pausado (pestaña oculta).
 * @returns {() => void} función que termina ya, con el valor final
 */
export function contar(el, hasta, duracion = 800) {
  const final = String(hasta);
  if (reducedMotion) { el.textContent = final; return () => {}; }

  el.setAttribute('aria-hidden', 'true');
  let inicio = 0;
  let ultimo = el.textContent;
  let hecho = false;

  const terminar = () => {
    if (hecho) return;
    hecho = true;
    cancelar();
    clearTimeout(seguro);
    el.textContent = final;
    el.removeAttribute('aria-hidden');
  };

  const cancelar = enCadaCuadro((t) => {
    if (!inicio) inicio = t;
    const p = Math.min(1, (t - inicio) / duracion);
    // floor: el valor final aparece justo al cumplirse la duración, no antes.
    const texto = String(p < 1 ? Math.floor(hasta * salida(p)) : hasta);
    if (texto !== ultimo) { el.textContent = texto; ultimo = texto; }
    if (p < 1) return true;
    terminar();
    return false;
  });
  const seguro = setTimeout(terminar, duracion + 150);
  return terminar;
}
