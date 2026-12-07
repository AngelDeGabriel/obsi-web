// Partículas OBSI · pesada (🔴)
// Una sola capa <canvas> 2D fija detrás del contenido. Cada partícula tiene un
// lugar en la nube y uno en cada forma; el scroll decide hacia qué forma va y
// cada una llega con su propio retraso (particle morphing + escena sticky).
//
// Recorrido:
//   · Hero: no hay nube. Cuando papel-app quita la hoja (evento
//     "papel:deshacer"), la hoja se vuelve partículas que caen en 800 ms
//     (--t-larga) y nace la nube. Mientras cae, el lienzo va encima del
//     tablero; después vuelve detrás del contenido.
//   · Franja y Servicios: la nube cae tenue (las tarjetas son opacas).
//   · Escena "en buenas manos" (data-anim="particulas", 300svh): cristal →
//     manos → anillos con app, web y engrane → logo OBSI → mano con celular.
//     Una frase por etapa e imanes de scroll (solo con la escena a la vista).
//   · Desde Proceso (banda clara, opaca) la nube se apaga y el lienzo se pausa.
// Cantidad según el equipo: 7000; 4500 con ≤4 núcleos o ≤4 GB; 2400 en
// celular, táctil o ahorro de datos. Los puntos de las formas están en
// particulas-datos.js y se cargan después del primer pintado.
// Usa el bucle único (enCadaCuadro) y el listener único de scroll de util.js;
// el bucle se detiene solo cuando no hay partículas a la vista.
// Menos movimiento: sin nube ni hoja; la escena muestra la figura final de
// cada etapa, quieta, y cambia de una a otra con un fundido de 200 ms.
// Sin JS o si falla: no hay lienzo y la escena es una banda corta con las frases.

import { alHacerScroll, enCadaCuadro, esCelular, esTactil, mientrasVisible, reducedMotion, trasPrimerPintado } from './util.js';

const PALETA = ['#EAF3FA', '#80CDF0', '#3380BA', '#195C95']; // hielo, destello, cristal, cobalto
const NIV = 5;               // niveles de opacidad por color (dibujo por lotes)
const MANOS_ASP = 4.68;      // ancho / alto de la franja de las manos
const HOJA_CAE = .8;         // s: la hoja se deshace (--t-larga)
const HOJA_ENCIMA = 1;       // s: lienzo encima del contenido mientras cae la hoja
const SIN_AVISO = 4000;      // ms: si papel-app nunca avisa, la nube aparece igual
const FUNDIDO = 200;         // ms entre figuras con menos movimiento (--t-corta)
const IMANES = [.04, .25, .46, .67, .88]; // centro de cada etapa en el recorrido

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const suave = (v) => v * v * (3 - 2 * v);
const entre = (a, b, v) => suave(clamp((v - a) / (b - a)));

// Formas dibujadas en un lienzo de 200×200 (se leen una sola vez).
const ICONOS = {
  web(c) {
    c.lineWidth = 12; c.beginPath(); c.roundRect(14, 34, 172, 132, 16); c.stroke();
    c.beginPath(); c.moveTo(14, 66); c.lineTo(186, 66); c.stroke();
    [36, 56, 76].forEach((x) => { c.beginPath(); c.arc(x, 50, 6, 0, 7); c.fill(); });
    c.fillRect(36, 90, 90, 12); c.fillRect(36, 116, 120, 12); c.fillRect(36, 142, 70, 12);
  },
  app(c) {
    c.lineWidth = 12; c.beginPath(); c.roundRect(54, 10, 92, 180, 20); c.stroke();
    c.fillRect(86, 166, 28, 8); c.fillRect(74, 40, 52, 10); c.fillRect(74, 62, 40, 10);
  },
  engrane(c) {
    c.translate(100, 100); c.beginPath();
    for (let i = 0; i < 18; i++) c.arc(0, 0, i % 2 ? 72 : 92, i / 18 * 6.283, (i + 1) / 18 * 6.283);
    c.closePath(); c.fill(); c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(0, 0, 54, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
    c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.stroke();
  },
  anillo(c) {
    c.lineWidth = 1.6;
    [[96, 26], [84, 22], [72, 19], [60, 16]].forEach(([rx, ry]) => { c.beginPath(); c.ellipse(100, 100, rx, ry, -.08, 0, 7); c.stroke(); });
  },
  // La hoja de papel-app: un rectángulo lleno. Sus partículas van en los azules
  // de la tinta (cristal y cobalto) para que se vean sobre el tablero claro.
  hoja(c) { c.fillRect(0, 0, 200, 200); },
};

function muestrear(fn, n) {
  const cc = document.createElement('canvas');
  cc.width = cc.height = 200;
  const g = cc.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff';
  fn(g);
  const d = g.getImageData(0, 0, 200, 200).data;
  const pts = [];
  const a = (j) => d[j * 4 + 3] > 128;
  for (let y = 1; y < 199; y++) for (let x = 1; x < 199; x++) {
    const j = y * 200 + x;
    if (!a(j)) continue;
    const borde = !a(j + 1) || !a(j - 1) || !a(j + 200) || !a(j - 200);
    if (Math.random() < (borde ? .8 : .55)) pts.push(x, y);
  }
  const k = pts.length / 2;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = (Math.random() * k) | 0;
    x[i] = (pts[j * 2] + Math.random()) / 200;
    y[i] = (pts[j * 2 + 1] + Math.random()) / 200;
  }
  return { x, y };
}

function cuantas() {
  if (esCelular() || esTactil || navigator.connection?.saveData) return 2400;
  const flojo = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return flojo ? 4500 : 7000;
}

// parte: la partícula con u en [desde, hasta) va a esa forma, dentro de esa caja.
const parte = (forma, cx, cy, ancho, alto, desde, hasta, extra) =>
  Object.assign({ forma, x0: cx - ancho / 2, y0: cy - alto / 2, ancho, alto, desde, hasta }, extra);

function quitarAnimacion(seccion) {
  seccion.dataset.anim = seccion.dataset.anim.split(/\s+/).filter((n) => n !== 'particulas').join(' ');
}

function armar(seccion, datos) {
  const quieto = reducedMotion;
  const lento = parseFloat(getComputedStyle(seccion).getPropertyValue('--lentitud')) || 1;
  const escenaHero = document.querySelector('[data-anim~="papel-app"]');
  const pasos = [...seccion.querySelectorAll('[data-paso]')];

  // ---------- Datos de las formas ----------
  const dec = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const raw = dec(datos.LOGO), TOTAL = raw.length / 7, dv = new DataView(raw.buffer);
  const rawM = dec(datos.MANOS), TOTAL_M = rawM.length / 5, dvM = new DataView(rawM.buffer);
  const rawC = dec(datos.CEL);
  const tono = (r, g, b) => (r > 200 && g > 200 ? 0 : g > 170 ? 1 : r < 60 ? 3 : 2);

  // ---------- Lienzo e imanes ----------
  const cv = document.createElement('canvas');
  cv.className = 'pt-lienzo';
  cv.setAttribute('aria-hidden', 'true');
  // Estilo en línea: el lienzo solo existe si este módulo arrancó.
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');

  // Cada imán queda donde su etapa está al centro (descontando el scroll-padding de la barra).
  seccion.insertAdjacentHTML('afterbegin', IMANES.map((f) =>
    `<i class="pt-iman" aria-hidden="true" style="top:calc(200svh * ${f} + var(--nav-alto) + 16px)"></i>`).join(''));
  mientrasVisible(seccion, (v) => seccion.classList.toggle('pt-imanes', v), { rootMargin: '-25% 0px -25% 0px', threshold: 0 });

  let N, P, W, H, DPR, movil, FORMAS = {}, anclas = [], finZona = Infinity;

  function crear() {
    N = cuantas();
    const F = () => new Float32Array(N);
    P = {
      z: F(), claro: new Uint8Array(N), col: new Uint8Array(N), hal: new Uint8Array(N), hr: F(), ha: F(), u: F(),
      hx: F(), hy: F(), ph: F(), sp: F(), dl: F(), x: F(), y: F(), f: F(), ox: F(), oy: F(), k: new Uint8Array(N),
    };
    const logo = { x: F(), y: F() };
    const manos = { x: F(), y: F(), c: new Uint8Array(N), l: F() };
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    for (let i = 0; i < N; i++) {
      const o = (i % TOTAL) * 7, ex = i >= TOTAL ? .004 : 0;
      logo.x[i] = dv.getUint16(o, true) / 1000 + (Math.random() - .5) * ex;
      logo.y[i] = dv.getUint16(o + 2, true) / 1000 + (Math.random() - .5) * ex;
      P.col[i] = tono(raw[o + 4], raw[o + 5], raw[o + 6]);
      const om = (i % TOTAL_M) * 5, em = i >= TOTAL_M ? .0015 : 0, lum = rawM[om + 4] / 255;
      manos.x[i] = dvM.getUint16(om, true) / 65535 + (Math.random() - .5) * em;
      manos.y[i] = dvM.getUint16(om + 2, true) / 65535 + (Math.random() - .5) * em * 5;
      manos.c[i] = lum > .8 ? 0 : lum > .6 ? 1 : 2; // luces blancas, medios tonos azul claro, sombras azul
      manos.l[i] = lum;
      P.z[i] = Math.random(); // profundidad: 0 lejos, 1 cerca
      P.hx[i] = Math.random() < .65 ? .5 + g() * .34 : Math.random();
      P.hy[i] = Math.random();
      P.ph[i] = Math.random() * 6.283; P.sp[i] = .5 + Math.random(); P.dl[i] = Math.random();
      P.claro[i] = Math.random() < .6 ? 0 : 1; P.u[i] = Math.random();
      P.hal[i] = Math.random() < .25 ? 1 : 0; P.hr[i] = .03 + Math.pow(Math.random(), 2.2) * .5; P.ha[i] = Math.random() * 6.283;
      P.x[i] = -1e4;
    }
    // Cristal: solo el isotipo (la parte de arriba del logo).
    const iso = [];
    for (let j = 0; j < TOTAL; j++) if (dv.getUint16(j * 7 + 2, true) / 1000 < .66) iso.push(j);
    const cristal = { x: F(), y: F() };
    for (let i = 0; i < N; i++) {
      const j = iso[(Math.random() * iso.length) | 0];
      cristal.x[i] = dv.getUint16(j * 7, true) / 1000 + (Math.random() - .5) * .006;
      cristal.y[i] = dv.getUint16(j * 7 + 2, true) / 1000 / .66 + (Math.random() - .5) * .006;
    }
    const T = rawC.length / 5, dC = new DataView(rawC.buffer), manoCel = { x: F(), y: F(), c: new Uint8Array(N) };
    for (let i = 0; i < N; i++) {
      const k = (i % T) * 5, e = i >= T ? .004 : 0, l = rawC[k + 4] / 255;
      manoCel.x[i] = dC.getUint16(k, true) / 65535 + (Math.random() - .5) * e;
      manoCel.y[i] = dC.getUint16(k + 2, true) / 65535 + (Math.random() - .5) * e;
      manoCel.c[i] = l > .8 ? 0 : l > .58 ? 1 : 2;
    }
    FORMAS = { logo, cristal, manos, manoCel };
    for (const k in ICONOS) FORMAS[k] = muestrear(ICONOS[k], N);
    figuras.length = 0;
  }

  function medir() {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; movil = esCelular();
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    limpio = true;
    const abs = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, left: r.left, w: r.width, h: r.height }; };
    anclas = [];
    // 1) La hoja de papel-app (solo mientras se deshace).
    const capa = escenaHero?.querySelector('.papel-capa');
    if (capa && conHoja) {
      const r = abs(capa);
      anclas.push({ tipo: 'hoja', etapas: [[parte('hoja', r.left + r.w / 2, r.top + r.h / 2, capa.offsetWidth, capa.offsetHeight, 0, .6, { rot: -.035 })]] });
    }
    // 2) La escena: cristal → manos → anillos → logo → mano con celular.
    const a = abs(seccion), m = movil;
    const cx = W * .5, cy = H * (m ? .44 : .42), cr = m ? Math.min(W * .34, H * .2) : H * .22;
    const mw = m ? W * 1.8 : Math.min(W * 1.02, H * 1.9), mh = mw / MANOS_ASP;
    const yDedos = cy + cr * .62 + mh * .16; // las puntas de los dedos quedan bajo el cristal
    const manos = parte('manos', W / 2, yDedos - mh * .16, mw, mh, 0, .66, { halo: .05, barrido: 1 });
    const ic = m ? W * .17 : Math.min(W * .085, H * .15), rx = m ? W * .4 : W * .24, ry = rx * .26;
    const orb = (k) => parte(['app', 'web', 'engrane'][k], cx, cy, ic, ic, .8 + k * .0667, .8 + (k + 1) * .0667, { orb: { k, rx, ry, cx, cy }, inclina: 1 });
    const la = m ? H * .3 : H * .38;
    // En celular las manos bajan en la etapa del logo para que "OBSI" no quede encima de ellas.
    const manosLogo = m ? parte('manos', W / 2, yDedos - mh * .16 + la * .4, mw, mh, 0, .66, { halo: .05, barrido: 1 }) : manos;
    anclas.push({ tipo: 'escena', top: a.top, alto: a.h, brillo: { cx, cy, r: cr * .95 }, etapas: [
      [parte('cristal', cx, cy, cr * .91, cr, .66, 1, { inclina: 1 })],
      [manos, parte('cristal', cx, cy, cr * .91, cr, .66, 1, { inclina: 1 })],
      [manos, parte('cristal', cx, cy, cr * .8, cr * .88, .66, .76, { inclina: 1 }), parte('anillo', cx, cy, rx * 2.1, rx * 2.1, .76, .8, { inclina: 1 }), orb(0), orb(1), orb(2)],
      [manosLogo, parte('logo', cx, cy - la * .14, la * 493 / 702, la, .66, 1, { inclina: 1 })],
      [parte('manoCel', W * (m ? .5 : .62), H * (m ? .6 : .56), H * (m ? .55 : .74) * .642, H * (m ? .55 : .74), 0, .8, { halo: .1, barrido: 1 })],
    ] });
    // 3) Fin de la zona con nube: el final de Servicios.
    const serv = document.getElementById('servicios');
    finZona = serv ? abs(serv).top + serv.offsetHeight : Infinity;
    figuras.length = 0;
  }

  // ---------- Estado ----------
  const cur = { x: -1e4, y: -1e4, activo: false, pulso: 0 };
  const incl = { x: 0, y: 0 }; // inclinación suave del cristal hacia el cursor
  let t = 0, prev = 0, corriendo = false, limpio = true, lienzoEncima = false, maxF = 0;
  let sep = 0, sepS = 0, pEsc = 0, ultimoScroll = 0, velScroll = 0, syPrev = scrollY, pasoActual = -1;
  let hojaT0 = null, conHoja = false;
  let orden = null;
  const cuenta = new Int32Array(PALETA.length * NIV + 1), inicio = new Int32Array(PALETA.length * NIV + 1);
  const dA = [0, 0, 0, 0], dB = [0, 0, 0, 0];
  const figuras = []; // menos movimiento: posiciones de cada etapa, ya calculadas

  // destino de la partícula i en una composición; out = [x, y, color (-1 = su color del logo), luz]
  function destino(comp, i, oy, w, out) {
    const u = P.u[i];
    for (const p of comp) if (u >= p.desde && u < p.hasta) {
      const S = FORMAS[p.forma];
      let x0 = p.x0, y0 = p.y0;
      if (p.orb) { const o = p.orb, an = t * .5 + o.k * 2.094; x0 = o.cx + Math.cos(an) * o.rx - p.ancho / 2; y0 = o.cy + Math.sin(an) * o.ry - p.alto / 2; }
      const sx = S.x[i], syy = S.y[i];
      let x = x0 + sx * p.ancho, y = y0 + oy + syy * p.alto;
      if (p.rot) { // la hoja va girada como en el HTML
        const ccx = x0 + p.ancho / 2, ccy = y0 + oy + p.alto / 2, c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - ccx, dy = y - ccy;
        x = ccx + dx * c - dy * s; y = ccy + dx * s + dy * c;
      }
      if (p.forma === 'manos') {
        // cada mano gira un poco desde su antebrazo, respira con su propio ritmo
        // y los dedos flotan más que el brazo
        const lado = sx < .5 ? -1 : 1, fase = lado > 0 ? 2.1 : 0;
        const pvx = x0 + (lado < 0 ? 0 : p.ancho), pvy = y0 + oy + p.alto * .5; // pivote en el antebrazo
        const th = -lado * (sepS * .28 + Math.sin(t * .42 + fase) * .022 + pEsc * .06);
        const lejos = Math.abs(sx - (lado < 0 ? 0 : 1)) * 2; // 0 en el brazo, 1 en las puntas
        const zoom = 1 + pEsc * .06;
        // giro 3D sutil: el brillo hace de profundidad
        const prof = (S.l[i] - .55) * p.alto * 1.1;
        const gy = lado * (Math.sin(t * .33 + fase) * .09 + pEsc * .1), gx = Math.sin(t * .27 + fase + 1) * .07 - pEsc * .05;
        x = pvx + (x - pvx) * Math.cos(gy) + prof * Math.sin(gy);
        y = pvy + (y - pvy) * Math.cos(gx) + prof * Math.sin(gx);
        const dx = x - pvx, dy = y - pvy, cs = Math.cos(th), sn = Math.sin(th);
        x = pvx + (dx * cs - dy * sn) * zoom + lado * sepS * W * .45;
        y = pvy + (dx * sn + dy * cs) * zoom + Math.sin(t * .6 + fase) * 4 + Math.sin(t * 1.1 + sx * 9 + fase) * 2.5 * lejos;
        // polvo que se desprende de las puntas de los dedos
        if (P.hal[i] && Math.abs(sx - .5) < .14) { const d = (t * .08 * P.sp[i] + P.ph[i]) % 1; x += lado * d * 40; y -= d * 50; }
      }
      if (p.inclina) { x += incl.x * 28 + (syy - .5) * p.alto * incl.x * .18; y += incl.y * 16 - (sx - .5) * p.ancho * incl.y * .12; }
      if (P.hal[i] && p.forma !== 'manos' && p.forma !== 'hoja') {
        const r = P.hr[i] * p.alto * (p.halo || 1), an = P.ha[i] + Math.sin(w * .6) * .5;
        x += Math.cos(an) * r + Math.sin(w) * 8; y += Math.sin(an) * r + Math.cos(w) * 8;
      } else { x += Math.sin(w * 1.7) * 1.2; y += Math.cos(w * 1.3) * 1.2; }
      // barrido de luz cada pocos segundos y destellos sueltos
      out[3] = 0;
      if (p.barrido) { const bpos = ((t * .22) % 1.7) - .35, dd = (sx + syy * .35) - bpos; if (dd > -.05 && dd < .02) out[3] = 1; }
      if (S.c && Math.sin(t * 2.3 + P.ph[i] * 37) > .985) out[3] = 1;
      out[0] = x; out[1] = y;
      out[2] = p.forma === 'hoja' ? 2 + P.claro[i] : p.forma === 'logo' || p.forma === 'cristal' ? -1 : S.c ? S.c[i] : P.claro[i];
      return true;
    }
    return false;
  }

  function marcarPaso(paso) {
    if (paso === pasoActual) return;
    pasos.forEach((el, k) => el.classList.toggle('pt-on', k === paso));
    pasoActual = paso;
  }

  function brillo(A, alfa, oy = 0) {
    if (!A.brillo || alfa < .05) return;
    const b = A.brillo, bx = b.cx + incl.x * 28, by = b.cy + oy + incl.y * 16, g = ctx.createRadialGradient(bx, by, 0, bx, by, b.r);
    g.addColorStop(0, `rgba(128,205,240,${.32 * alfa})`);
    g.addColorStop(.45, `rgba(51,128,186,${.14 * alfa})`);
    g.addColorStop(1, 'rgba(51,128,186,0)');
    ctx.fillStyle = g;
    ctx.fillRect(bx - b.r, by - b.r, b.r * 2, b.r * 2);
  }

  // ---------- Cuadro (con movimiento) ----------
  function cuadro(now) {
    const dt = Math.min((now - prev) / 1000, .05) / lento;
    prev = now;
    t += dt;
    const sy = scrollY;
    velScroll += ((dt ? (sy - syPrev) / dt : 0) - velScroll) * .3;
    syPrev = sy;
    const sig = 1 - Math.exp(-dt * 6);
    incl.x += ((cur.activo ? (cur.x / W - .5) * 2 : 0) - incl.x) * sig * .5;
    incl.y += ((cur.activo ? (cur.y / H - .5) * 2 : 0) - incl.y) * sig * .5;

    let A = null, F = 0, eA = 0, eB = 0, s = 0, oy = 0;
    // parado, o solo con la inercia final del trackpad
    const quieta = now - ultimoScroll > 140 || Math.abs(velScroll) < H * .25;
    const kV = 1 - Math.exp(-dt * 5);
    // Avance suavizado: aunque bajes rápido, la secuencia se ve completa, y al
    // soltar el scroll la forma termina de armarse en la etapa más cercana.
    const avanzar = (a, rawV, n) => {
      if (a.vS === undefined) a.vS = rawV;
      const obj = quieta ? Math.round(rawV) : rawV;
      a.vS += (obj - a.vS) * kV;
      const v = clamp(a.vS / n) * n, j = Math.min(n - 1, Math.floor(v));
      return [j, j + 1, clamp(((v - j) - .3) / .4)];
    };
    for (const a of anclas) {
      let f, ea = 0, eb = 0, ss = 0, o = -sy;
      if (a.tipo === 'escena') {
        const fin = a.top + a.alto - H, d = Math.max(a.top - sy, sy - fin, 0) / H;
        f = 1 - entre(.02, .5, d);
        o = sy < a.top ? a.top - sy : sy > fin ? fin - sy : 0;
        const p = clamp((sy - a.top) / (a.alto - H));
        [ea, eb, ss] = avanzar(a, clamp((p - .04) / .84) * 4, 4);
        const pS = Math.min(1, a.vS / 3);
        if (f > F) { sep = .18 * (1 - entre(.02, .3, pS)); pEsc = clamp(pS); } // entran separadas y se acercan
        marcarPaso(f > .5 ? Math.max(0, Math.min(4, Math.round(a.vS))) : -1);
      } else { // hoja: se deshace en HOJA_CAE; si bajas, se va antes
        f = Math.min(1 - entre(0, HOJA_CAE, t - hojaT0), 1 - entre(.02, .25, sy / H));
      }
      if (f > F) { F = f; A = a; eA = ea; eB = eb; s = ss; oy = o; }
    }
    sepS += (sep - sepS) * (1 - Math.exp(-dt * 2.2));
    const cA = A && A.etapas[eA], cB = A && A.etapas[eB];

    // Nube: nace al terminar de caer la hoja y se apaga al llegar a Proceso.
    const nubeT = hojaT0 === null ? 0 : conHoja ? entre(HOJA_ENCIMA - .2, HOJA_ENCIMA + .8, t - hojaT0) : entre(0, 1.1, t - hojaT0);
    const zona = 1 - entre(-.1, .5, (sy + H - finZona) / H);
    const aNube = (movil ? .22 : .28) * nubeT * zona, aLogo = .95;

    const encima = conHoja && t - hojaT0 < HOJA_ENCIMA;
    if (encima !== lienzoEncima) { lienzoEncima = encima; cv.style.zIndex = encima ? '40' : '-1'; }

    // Nada a la vista: se limpia una vez y el bucle se detiene.
    if (aNube < .004 && F < .004 && maxF < .01) {
      if (!limpio) { ctx.clearRect(0, 0, W, H); limpio = true; }
      corriendo = false;
      return false;
    }
    limpio = false;

    const FH = H * 1.4, seguir = 1 - Math.exp(-dt * 5.5);
    const usarCursor = cur.activo || cur.pulso > 0;
    const R = cur.pulso > 0 ? 140 : 110, R2 = R * R, RA = 190, RA2 = RA * RA, vuelta = Math.exp(-dt * 4);
    if (cur.pulso > 0) cur.pulso = Math.max(0, cur.pulso - dt * 2.5);
    const hojaCae = A && A.tipo === 'hoja';
    let mf = 0;

    for (let i = 0; i < N; i++) {
      const w = t * .35 * P.sp[i] + P.ph[i];
      const z = P.z[i];
      const nx = P.hx[i] * W + Math.sin(w) * 16 - incl.x * (z - .4) * 40;
      let ny = (P.hy[i] * FH - sy * (.15 + z * .3) + t * (10 + z * 16)) % FH;
      if (ny < 0) ny += FH;
      ny = ny - H * .2 - incl.y * (z - .4) * 24;
      let tx = nx, ty = ny, m = 0, color = -1, luzX = 0;
      if (A) {
        const inA = destino(cA, i, oy, w, dA);
        let inB = inA;
        if (eA !== eB) inB = destino(cB, i, oy, w, dB);
        else { dB[0] = dA[0]; dB[1] = dA[1]; dB[2] = dA[2]; dB[3] = dA[3]; }
        if (inA || inB) {
          const si = eA === eB ? 0 : suave(clamp((s - P.dl[i] * .3) / .7));
          const ax = inA ? dA[0] : nx, ay = inA ? dA[1] : ny, bx = inB ? dB[0] : nx, by = inB ? dB[1] : ny;
          const lx = ax + (bx - ax) * si, ly = ay + (by - ay) * si;
          m = (inA ? 1 - si : 0) + (inB ? si : 0);
          color = si < .5 ? (inA ? dA[2] : dB[2]) : (inB ? dB[2] : dA[2]);
          luzX = si < .5 ? (inA ? dA[3] : 0) : (inB ? dB[3] : 0);
          // la hoja se deshace de arriba hacia abajo (el retraso depende de la altura del punto)
          const dl = hojaCae ? clamp((ly - (A.etapas[0][0].y0 + oy)) / A.etapas[0][0].alto) * .7 + P.dl[i] * .3 : P.dl[i];
          const ff = hojaCae ? suave(clamp((F - (1 - dl) * .6) / .4)) : suave(clamp((F - P.dl[i] * .35) / .65));
          const arco = (si * (1 - si) * 4 * 30 + ff * (1 - ff) * 4 * 30) * Math.sin(P.ph[i]);
          tx = nx + (lx - nx) * ff + arco; ty = ny + (ly - ny) * ff; m *= ff;
        }
      }
      if (P.x[i] < -9e3) { const ini = hojaCae; P.x[i] = ini ? tx : nx; P.y[i] = ini ? ty : ny; }
      else if (m === 0 && P.f[i] < .01 && Math.abs(ty - P.y[i]) > H * .7) { P.x[i] = tx; P.y[i] = ty; }
      else {
        const ex = tx - P.x[i], ey = ty - P.y[i], lejos2 = ex * ex + ey * ey;
        const kk = lejos2 > 6400 ? 1 - Math.exp(-dt * 9) : seguir;
        P.x[i] += ex * kk; P.y[i] += ey * kk;
      }
      // La hoja empieza ya armada sobre el papel (sin fundido de entrada).
      P.f[i] = hojaCae && P.f[i] === 0 && m > .99 ? 1 : P.f[i] + (m - P.f[i]) * seguir;
      if (P.f[i] > mf) mf = P.f[i];

      P.ox[i] *= vuelta; P.oy[i] *= vuelta;
      if (usarCursor) {
        const dx = P.x[i] + P.ox[i] - cur.x, dy = P.y[i] + P.oy[i] - cur.y, d2 = dx * dx + dy * dy;
        if (P.f[i] > .5 || cur.pulso > 0) {
          if (d2 < R2 && d2 > 1) { const d = Math.sqrt(d2), e = (1 - d / R) * 260 * dt * (cur.pulso > 0 ? 3 * cur.pulso : 1); P.ox[i] += dx / d * e; P.oy[i] += dy / d * e; }
        } else if (d2 < RA2 && d2 > 400) { const d = Math.sqrt(d2), e = (1 - d / RA) * 90 * dt; P.ox[i] -= dx / d * e; P.oy[i] -= dy / d * e; }
      }
      const a = aNube + (aLogo - aNube) * P.f[i] * (P.hal[i] ? .55 - P.hr[i] * .5 : 1);
      const c = luzX && P.f[i] > .5 ? 0 : color >= 0 && P.f[i] > .3 ? color : P.col[i];
      P.k[i] = luzX && P.f[i] > .5 ? NIV - 1 : c * NIV + Math.min(NIV - 1, ((a - aNube) / (aLogo - aNube) * NIV) | 0);
    }
    maxF = mf;

    ctx.clearRect(0, 0, W, H);
    if (A && A.tipo === 'escena') brillo(A, F * (eB === 4 ? 1 - s : eA === 4 ? 0 : 1), oy);
    dibujar(aNube, aLogo);
    return true;
  }

  // Dibujo por lotes: un relleno por color y nivel de opacidad (orden por counting sort).
  function dibujar(aNube, aLogo) {
    const NK = PALETA.length * NIV;
    if (!orden || orden.length !== N) orden = new Int32Array(N);
    cuenta.fill(0);
    for (let i = 0; i < N; i++) cuenta[P.k[i] + 1]++;
    for (let k = 1; k <= NK; k++) cuenta[k] += cuenta[k - 1];
    inicio.set(cuenta);
    for (let i = 0; i < N; i++) orden[inicio[P.k[i]]++] = i;
    for (let key = 0; key < NK; key++) {
      const a0 = cuenta[key], a1 = cuenta[key + 1];
      if (a0 === a1) continue;
      const c = (key / NIV) | 0, l = key % NIV, sz = 1 + l * .15;
      ctx.globalAlpha = aNube + (aLogo - aNube) * l / (NIV - 1);
      if (ctx.globalAlpha < .01) continue;
      ctx.fillStyle = PALETA[c];
      ctx.beginPath();
      for (let j = a0; j < a1; j++) {
        const i = orden[j], x = P.x[i] + P.ox[i], y = P.y[i] + P.oy[i];
        if (y < -4 || y > H + 4) continue;
        ctx.rect(x, y, sz, sz);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function despertar() {
    if (corriendo || quieto) return;
    corriendo = true;
    prev = performance.now();
    enCadaCuadro(cuadro);
  }

  // ---------- Menos movimiento: figuras quietas con fundido de 200 ms ----------
  const fundido = { actual: -1, antes: -1, t0: 0, corriendo: false };

  // Posiciones de la figura de la etapa e (sin scroll), por color.
  function figura(a, e) {
    if (figuras[e]) return figuras[e];
    sepS = 0; pEsc = Math.min(1, e / 3);
    const x = new Float32Array(N), y = new Float32Array(N), porColor = PALETA.map(() => []);
    for (let i = 0; i < N; i++) {
      if (!destino(a.etapas[e], i, 0, P.ph[i], dA)) continue;
      x[i] = dA[0]; y[i] = dA[1];
      porColor[dA[2] < 0 ? P.col[i] : dA[2]].push(i);
    }
    figuras[e] = { x, y, porColor };
    return figuras[e];
  }

  function pintarFigura(a, e, oy, alfa) {
    if (alfa < .01) return;
    if (e < 4) brillo(a, alfa, oy);
    const fg = figura(a, e);
    ctx.globalAlpha = .95 * alfa;
    fg.porColor.forEach((lista, c) => {
      ctx.fillStyle = PALETA[c];
      ctx.beginPath();
      for (const i of lista) {
        const yy = fg.y[i] + oy;
        if (yy < -4 || yy > H + 4) continue;
        ctx.rect(fg.x[i], yy, 1.6, 1.6);
      }
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function pintarQuieto(now = performance.now()) {
    const a = anclas.find((x) => x.tipo === 'escena');
    const sy = scrollY;
    const fin = a.top + a.alto - H;
    const oy = sy < a.top ? a.top - sy : sy > fin ? fin - sy : 0;
    const visible = Math.abs(oy) < H;
    const e = Math.round(clamp((clamp((sy - a.top) / (a.alto - H)) - .04) / .84) * 4);
    if (visible && e !== fundido.actual) {
      fundido.antes = fundido.actual;
      fundido.actual = e;
      fundido.t0 = now;
      if (!fundido.corriendo) {
        fundido.corriendo = true;
        enCadaCuadro((ahora) => { const sigue = pintarQuieto(ahora); fundido.corriendo = sigue; return sigue; });
      }
    }
    marcarPaso(visible && Math.abs(oy) < H * .5 ? e : -1);
    if (!visible) {
      if (!limpio) { ctx.clearRect(0, 0, W, H); limpio = true; }
      return false;
    }
    limpio = false;
    const k = clamp((now - fundido.t0) / (FUNDIDO * lento));
    ctx.clearRect(0, 0, W, H);
    if (k < 1 && fundido.antes >= 0) pintarFigura(a, fundido.antes, oy, 1 - k);
    pintarFigura(a, fundido.actual, oy, fundido.antes >= 0 ? k : 1);
    return k < 1;
  }

  // ---------- Arranque ----------
  medir();
  crear();

  if (quieto) {
    alHacerScroll(() => pintarQuieto());
    pintarQuieto();
  } else {
    alHacerScroll(() => { ultimoScroll = performance.now(); despertar(); });
    if (!esTactil) {
      addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { cur.x = e.clientX; cur.y = e.clientY; cur.activo = true; } }, { passive: true });
      document.documentElement.addEventListener('pointerleave', () => { cur.activo = false; });
    } else {
      addEventListener('pointerdown', (e) => { cur.x = e.clientX; cur.y = e.clientY; cur.pulso = 1; despertar(); }, { passive: true });
    }
    // La hoja de papel-app: la toma cuando papel-app avisa que se va.
    const empezarNube = (hoja) => {
      if (hojaT0 !== null) return;
      hojaT0 = t;
      conHoja = hoja;
      if (hoja) medir();
      despertar();
    };
    if (!escenaHero || escenaHero.dataset.papel === 'deshecha' || escenaHero.classList.contains('pa-fin')) {
      empezarNube(false);
    } else {
      escenaHero.classList.add('pa-particulas');
      escenaHero.addEventListener('papel:deshacer', () => empezarNube(true), { once: true });
      setTimeout(() => empezarNube(false), SIN_AVISO);
    }
    despertar();
  }

  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const n = N;
      medir();
      if (cuantas() !== n) crear();
      if (quieto) { fundido.actual = -1; pintarQuieto(); } else despertar();
    }, 150);
  });
}

export function iniciar(secciones) {
  const seccion = secciones[0];
  if (!seccion) return;
  // Los puntos de las formas se cargan después del primer pintado.
  trasPrimerPintado(() => {
    import('./particulas-datos.js')
      .then((datos) => armar(seccion, datos))
      .catch((error) => {
        console.warn('[anim] "particulas" no arrancó:', error);
        quitarAnimacion(seccion);
      });
  });
}
