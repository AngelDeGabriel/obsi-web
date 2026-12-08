// Partículas OBSI · motor (lo carga particulas.js cuando el hero ya entró).
// Aquí vive todo el dibujo: nube, hoja, escena y menos movimiento. Ver la
// descripción completa en particulas.js.

import { alHacerScroll, enCadaCuadro, esCelular, esTactil, reducedMotion } from './util.js';

const PALETA = ['#EAF3FA', '#80CDF0', '#3380BA', '#195C95']; // hielo, destello, cristal, cobalto
const N_ESCRITORIO = 16000; // la misma densidad que la demo aprobada
const N_FLOJO = 7000;       // ≤4 núcleos o ≤4 GB (igual que la demo)
const N_CELULAR = 6000;     // celular, táctil o ahorro de datos (se ve llena y cabe a 60 fps con CPU 4×)
const NIV = 5;               // niveles de opacidad por color (dibujo por lotes)
const MANOS_ASP = 4.68;      // ancho / alto de la franja de las manos
const MANOS_ARRIBA = .12, MANOS_ABAJO = .92; // dónde empieza y acaba su silueta en el alto de su caja
const HOJA_CAE = .8;         // s: la hoja se deshace (--t-larga)
const HOJA_ENCIMA = 1;       // s: lienzo encima del contenido mientras cae la hoja
const SIN_AVISO = 4000;      // ms: si papel-app nunca avisa, la nube aparece igual
const FUNDIDO = 200;         // ms entre figuras con menos movimiento (--t-corta)
const ASENTAR = 500;         // ms: al soltar el scroll, todo llega a la figura (--t-media)
const ORILLA = .6;           // de cada figura, esta parte va a su orilla (densa y brillante); el resto, al relleno
const B_RELLENO = .45;       // brillo del relleno (la orilla, 1)
const RESPIRA = .015;        // en reposo, cada figura respira: ±1.5 % de escala y un pulso suave de brillo
const ARISTA = .78;          // del cristal, esta parte va a sus aristas (líneas de puntos, como el logo real); el resto, relleno tenue

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const suave = (v) => v * v * (3 - 2 * v);
const entre = (a, b, v) => suave(clamp((v - a) / (b - a)));
// La curva del sitio (--ease: cubic-bezier(.22, 1, .36, 1)): x → y.
const curvaSitio = (x) => {
  const bz = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  let lo = 0, hi = 1, t = x;
  for (let k = 0; k < 24; k++) { t = (lo + hi) / 2; if (bz(t, .22, .36) < x) lo = t; else hi = t; }
  return bz(t, 1, 1);
};

// Formas sin imagen: el anillo (4 elipses, como en la demo) y la hoja (un
// rectángulo lleno) se calculan aquí; los íconos vienen ya muestreados en
// particulas-datos.js. El navegador no dibuja ni lee ningún lienzo para armarlas.
const ELIPSES = [[96, 26], [84, 22], [72, 19], [60, 16]]; // radios en un lienzo de 200
function anillo(n) {
  const x = new Float32Array(n), y = new Float32Array(n), c = Math.cos(-.08), s = Math.sin(-.08);
  for (let i = 0; i < n; i++) {
    const [rx, ry] = ELIPSES[i % 4], a = Math.random() * 6.283;
    const ex = Math.cos(a) * rx + (Math.random() - .5) * 1.6, ey = Math.sin(a) * ry + (Math.random() - .5) * 1.6;
    x[i] = (100 + ex * c - ey * s) / 200;
    y[i] = (100 + ex * s + ey * c) / 200;
  }
  return { x, y };
}
// Reparto con peso en las orillas: ORILLA de las veces sale un punto de la
// orilla de la figura y las demás uno del relleno. Cada lista va barajada y se
// recorre en orden (un punto no se repite hasta agotar su lista); tomar.borde
// dice de cuál salió y tomar.repetido si ya se había usado (para moverlo un
// poco). Las orillas vienen marcadas en los datos (BORDES, un bit por punto);
// sin ellas, todo cuenta como orilla.
const esBorde = (B, j) => (B[j >> 3] >> (j & 7)) & 1;
const rango = (n) => Array.from({ length: n }, (_, j) => j);
function barajar(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function repartidor(indices, B) {
  const borde = [], relleno = [];
  for (const j of indices) (B && !esBorde(B, j) ? relleno : borde).push(j);
  barajar(borde); barajar(relleno);
  let ib = 0, ir = 0;
  const tomar = () => {
    tomar.borde = borde.length > 0 && (!relleno.length || Math.random() < ORILLA);
    if (tomar.borde) { tomar.repetido = ib >= borde.length; return borde[ib++ % borde.length]; }
    tomar.repetido = ir >= relleno.length; return relleno[ir++ % relleno.length];
  };
  tomar.borde = false; tomar.repetido = false;
  return tomar;
}

// La hoja de papel-app: un rectángulo con su orilla marcada y el relleno
// tenue. Sus partículas van en los azules de la tinta (cristal y cobalto) para
// que se vean sobre el tablero claro.
function hoja(n) {
  const x = new Float32Array(n), y = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (Math.random() < ORILLA) {
      const t = Math.random() * 4, lado = t | 0, u = t - lado, e = (Math.random() - .5) * .006;
      x[i] = lado === 0 ? u : lado === 1 ? 1 + e : lado === 2 ? 1 - u : e;
      y[i] = lado === 0 ? e : lado === 1 ? u : lado === 2 ? 1 + e : 1 - u;
      b[i] = 1;
    } else { x[i] = Math.random(); y[i] = Math.random(); b[i] = B_RELLENO; }
  }
  return { x, y, b };
}

// atob → bytes (un ciclo simple: Uint8Array.from con función es varias veces más lento).
function bytes(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

// Íconos ya muestreados: x, y uint16 (4 bytes por punto), con peso en sus orillas.
function icono(b64, n, bordes) {
  const r = bytes(b64), d = new DataView(r.buffer), T = r.length / 4;
  const x = new Float32Array(n), y = new Float32Array(n), b = new Float32Array(n), tomar = repartidor(rango(T), bordes && bytes(bordes));
  for (let i = 0; i < n; i++) {
    const k = tomar() * 4, e = tomar.repetido ? .006 : 0;
    x[i] = d.getUint16(k, true) / 65535 + (Math.random() - .5) * e;
    y[i] = d.getUint16(k + 2, true) / 65535 + (Math.random() - .5) * e;
    b[i] = tomar.borde ? 1 : B_RELLENO;
  }
  return { x, y, b };
}

// Tabla de senos (4096 pasos) para las oscilaciones de cada partícula: misma
// curva que Math.sin (error < 0.002, menos de 0.03 px en estas amplitudes) sin
// su costo dentro del ciclo de 16 000 partículas.
const TAB = 4096, MASK = TAB - 1, KTAB = TAB / (Math.PI * 2), SENO = new Float32Array(TAB);
for (let i = 0; i < TAB; i++) SENO[i] = Math.sin(i / KTAB);
const sen = (x) => SENO[((x * KTAB) | 0) & MASK];
const cos = (x) => SENO[(((x * KTAB) | 0) + 1024) & MASK];

// Cuántas partículas usa este equipo. particulas.js la usa para pedir los
// puntos extra de las manos (particulas-datos-mas.js) solo cuando hacen falta.
export function cuantas() {
  if (esCelular() || esTactil || navigator.connection?.saveData) return N_CELULAR;
  const flojo = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return flojo ? N_FLOJO : N_ESCRITORIO;
}

// ---------- Pintores: WebGL (un solo dibujo por cuadro) o 2D de respaldo ----------
// Los dos pintan lo mismo: cuadritos de .75 a 2 px con el borde suavizado
// según cuánto cubren de cada pixel (como rect() en 2D), por color y nivel de
// opacidad, en el mismo orden. WebGL le quita al hilo principal el costo de
// armar y rellenar miles de rect() en cada cuadro; si no hay WebGL (o se
// pierde el contexto y no vuelve), se usa el 2D de siempre: un trazo por
// color y nivel.
//   tam(W, H, DPR) · limpiar() · brillo(x, y, r, alfa)
//   puntos(X, Y, K, S, cuenta, n, alfas, dy): X, Y, K ya ordenados por clave
//   (color × NIV + nivel); S, el lado de cada cuadrito (profundidad);
//   cuenta[k]..cuenta[k + 1] son los de la clave k; alfas[nivel] es la
//   opacidad de cada nivel; dy mueve todo en vertical.
const RGB = PALETA.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255));
// Lado del cuadrito: crece con el nivel y con la profundidad (los del frente, más grandes).
const tamNivel = (l) => 1 + l * .15;
const tamProf = (z) => .75 + z * .5;

// El halo de luz detrás del cristal: un degradado radial (alfa = 1).
function degradado(c, x, y, r, alfa) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(128,205,240,${.32 * alfa})`);
  g.addColorStop(.45, `rgba(51,128,186,${.14 * alfa})`);
  g.addColorStop(1, 'rgba(51,128,186,0)');
  return g;
}

function pintor2D(cv) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0;
  return {
    tipo: '2d',
    tam(w, h, dpr) {
      W = w; H = h;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    limpiar() { ctx.clearRect(0, 0, W, H); },
    brillo(x, y, r, alfa) {
      ctx.fillStyle = degradado(ctx, x, y, r, alfa);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
    puntos(X, Y, K, S, cuenta, n, alfas, dy) {
      const yMin = -4 - dy, yMax = H + 4 - dy;
      for (let key = 0; key < PALETA.length * NIV; key++) {
        const a0 = cuenta[key], a1 = cuenta[key + 1], l = key % NIV;
        if (a0 === a1 || alfas[l] < .01) continue;
        ctx.globalAlpha = alfas[l];
        ctx.fillStyle = PALETA[(key / NIV) | 0];
        ctx.beginPath();
        for (let j = a0; j < a1; j++) { const y = Y[j]; if (y > yMin && y < yMax) { const sz = S[j]; ctx.rect(X[j], y + dy, sz, sz); } }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}

// Cada partícula es un punto de WebGL un poco más grande que su cuadrito; el
// fragmento calcula qué parte del pixel cubre el cuadrito (en pixeles reales)
// y pinta con esa opacidad: el mismo suavizado de borde que rect() en 2D.
const VS_PUNTOS = `
attribute float aX; attribute float aY; attribute float aK; attribute float aS;
uniform vec2 uDev; uniform float uDpr; uniform float uDy;
uniform vec3 uCol[${PALETA.length}]; uniform float uAlfa[${NIV}];
varying vec4 vCaja; varying vec4 vCol;
void main() {
  float c = floor((aK + .5) / ${NIV}.);
  float l = aK - c * ${NIV}.;
  float sz = aS;
  vec2 p0 = vec2(aX, aY + uDy) * uDpr, p1 = p0 + sz * uDpr;
  vCaja = vec4(p0.x, uDev.y - p1.y, p1.x, uDev.y - p0.y);
  vec2 cen = (p0 + p1) * .5;
  gl_Position = vec4(cen.x / uDev.x * 2. - 1., 1. - cen.y / uDev.y * 2., 0., 1.);
  gl_PointSize = ceil(sz * uDpr) + 2.;
  vCol = vec4(uCol[int(c + .5)], uAlfa[int(l + .5)]);
}`;
const FS_PUNTOS = `
precision highp float;
varying vec4 vCaja; varying vec4 vCol;
void main() {
  vec2 f = floor(gl_FragCoord.xy);
  vec2 cubre = clamp(min(f + 1., vCaja.zw) - max(f, vCaja.xy), 0., 1.);
  float a = vCol.a * cubre.x * cubre.y;
  if (a <= 0.) discard;
  gl_FragColor = vec4(vCol.rgb * a, a);
}`;
const VS_BRILLO = `
attribute vec2 aP;
uniform vec4 uCaja; uniform vec2 uDev;
varying vec2 vUV;
void main() {
  vec2 p = uCaja.xy + aP * uCaja.zw;
  vUV = aP;
  gl_Position = vec4(p.x / uDev.x * 2. - 1., 1. - p.y / uDev.y * 2., 0., 1.);
}`;
const FS_BRILLO = `
precision mediump float;
uniform sampler2D uT; uniform float uA;
varying vec2 vUV;
void main() { gl_FragColor = texture2D(uT, vUV) * uA; }`;

function pintorGL(cv) {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  // estado: 0 compilando, 1 listo, -1 falló. Los shaders se compilan en la GPU
  // mientras sigue el armado; el resultado se mira justo antes del primer
  // dibujo (preguntarlo antes bloquearía el hilo principal).
  let pp, pb, u = {}, bX, bY, bK, bS, bQ, tex, texClave = '', cap = 0, W = 1, H = 1, DPR = 1, perdido = false, estado = 0;
  const compilar = (vs, fs, attrs) => {
    const p = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(tipo);
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh);
    }
    attrs.forEach((a, k) => gl.bindAttribLocation(p, k, a));
    gl.linkProgram(p);
    return p;
  };
  function empezar() {
    pp = compilar(VS_PUNTOS, FS_PUNTOS, ['aX', 'aY', 'aK', 'aS']);
    pb = compilar(VS_BRILLO, FS_BRILLO, ['aP']);
    estado = 0;
  }
  function terminar() {
    if (estado) return estado > 0;
    if (!gl.getProgramParameter(pp, gl.LINK_STATUS) || !gl.getProgramParameter(pb, gl.LINK_STATUS)) { estado = -1; return false; }
    for (const n of ['uDev', 'uDpr', 'uDy', 'uCol', 'uAlfa']) u[n] = gl.getUniformLocation(pp, n);
    for (const n of ['uCaja', 'uT', 'uA']) u['b' + n] = gl.getUniformLocation(pb, n);
    u.bDev = gl.getUniformLocation(pb, 'uDev');
    gl.useProgram(pp);
    gl.uniform3fv(u.uCol, new Float32Array(RGB.flat()));
    [bX, bY, bK, bS, bQ] = [0, 0, 0, 0, 0].map(() => gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, bQ);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    tex = gl.createTexture(); texClave = ''; cap = 0;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // colores ya multiplicados por su alfa (como el 2D)
    gl.clearColor(0, 0, 0, 0);
    estado = 1;
    vista();
    return true;
  }
  const listo = () => !perdido && (estado > 0 || (estado === 0 && terminar()));
  function vista() {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(pp); gl.uniform2f(u.uDev, cv.width, cv.height); gl.uniform1f(u.uDpr, DPR);
    gl.useProgram(pb); gl.uniform2f(u.bDev, cv.width, cv.height);
  }
  // El halo se pinta una vez con el 2D del navegador (el mismo degradado) y se
  // usa como textura; solo cambia su opacidad.
  function texturaBrillo(r) {
    const clave = `${r}|${DPR}`;
    if (clave === texClave) return;
    texClave = clave;
    const lado = Math.max(2, Math.ceil(r * 2 * DPR)), c = document.createElement('canvas');
    c.width = c.height = lado;
    const x = c.getContext('2d');
    x.fillStyle = degradado(x, lado / 2, lado / 2, lado / 2, 1);
    x.fillRect(0, 0, lado, lado);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  empezar();
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdido = true; });
  cv.addEventListener('webglcontextrestored', () => { perdido = false; empezar(); });
  const alfas = new Float32Array(NIV);
  return {
    tipo: 'webgl',
    // ¿Compiló? (si no, el motor cambia al pintor 2D)
    comprobar: () => estado === 0 ? terminar() : estado > 0,
    tam(w, h, dpr) {
      W = w; H = h; DPR = dpr;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      if (estado > 0 && !perdido) vista();
    },
    limpiar() { if (listo()) gl.clear(gl.COLOR_BUFFER_BIT); },
    brillo(x, y, r, alfa) {
      if (!listo()) return;
      texturaBrillo(r);
      gl.useProgram(pb);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3);
      gl.bindBuffer(gl.ARRAY_BUFFER, bQ);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(u.buT, 0); gl.uniform1f(u.buA, alfa);
      gl.uniform4f(u.buCaja, (x - r) * DPR, (y - r) * DPR, r * 2 * DPR, r * 2 * DPR);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    puntos(X, Y, K, S, cuenta, n, alfasNivel, dy) {
      if (!n || !listo()) return;
      gl.useProgram(pp);
      if (cap < n) { // el tamaño de los búferes solo crece
        cap = X.length;
        for (const b of [bX, bY, bK, bS]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, cap * 4, gl.DYNAMIC_DRAW); }
      }
      [X, Y, K, S].forEach((A, k) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, [bX, bY, bK, bS][k]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, A.subarray(0, n));
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k, 1, gl.FLOAT, false, 0, 0);
      });
      for (let l = 0; l < NIV; l++) alfas[l] = alfasNivel[l] < .01 ? 0 : alfasNivel[l];
      gl.uniform1fv(u.uAlfa, alfas);
      gl.uniform1f(u.uDy, dy);
      gl.drawArrays(gl.POINTS, 0, n);
    },
  };
}

// parte: la partícula con u en [desde, hasta) va a esa forma, dentro de esa caja.
const parte = (forma, cx, cy, ancho, alto, desde, hasta, extra) =>
  Object.assign({ forma, x0: cx - ancho / 2, y0: cy - alto / 2, ancho, alto, desde, hasta }, extra);


export function armar(seccion, datos, mas = null) {
  const quieto = reducedMotion;
  const lento = parseFloat(getComputedStyle(seccion).getPropertyValue('--lentitud')) || 1;
  const escenaHero = document.querySelector('[data-anim~="papel-app"]');
  const pasos = [...seccion.querySelectorAll('[data-paso]')];

  // ---------- Datos de las formas ----------
  const raw = bytes(datos.LOGO), TOTAL = raw.length / 7, dv = new DataView(raw.buffer);
  // Con los puntos extra (escritorio), cada partícula de las manos tiene su propio punto.
  const unir = (a, b) => { if (!b) return a; const u = new Uint8Array(a.length + b.length); u.set(a); u.set(b, a.length); return u; };
  const rawM = unir(bytes(datos.MANOS), mas && bytes(mas.MANOS)), TOTAL_M = rawM.length / 5, dvM = new DataView(rawM.buffer);
  const rawC = unir(bytes(datos.CEL), mas && bytes(mas.CEL));
  // Orillas (un bit por punto; 7000 puntos = bytes completos, así se pueden unir).
  // Las manos no llevan: van como en la demo, con su volumen y sombreado por dentro.
  const BOR = datos.BORDES, BORm = mas && mas.BORDES;
  const BL = BOR ? bytes(BOR.LOGO) : null;
  const BC = BOR ? unir(bytes(BOR.CEL), BORm && bytes(BORm.CEL)) : null;
  // Aristas y caras del isotipo real, en la caja del cristal (4 bytes por punto).
  const rawA = datos.ARISTAS ? bytes(datos.ARISTAS) : null, dA = rawA && new DataView(rawA.buffer);

  // Mano con celular, en tres partes para que el teléfono se lea de un vistazo:
  // el contorno (un rectángulo redondeado calculado, denso y claro), la
  // pantalla casi vacía con el logo OBSI chico y la mano (sus propios puntos,
  // un tono más tenue). El antebrazo se desvanece antes de los bordes de la
  // imagen, así no se ve cortado. Medidas en la caja de la figura: x de 0 a 1
  // (ancho) e y de 0 a 1 (alto); el ancho es CEL_ASP del alto.
  const CEL_ASP = .642, TEL = { x0: .178, x1: .652, y0: .05, y1: .676, r: .034 };
  const enTel = (x, y, m) => x > TEL.x0 - m / CEL_ASP && x < TEL.x1 + m / CEL_ASP && y > TEL.y0 - m && y < TEL.y1 + m;
  const dC = new DataView(rawC.buffer), manoPts = [];
  for (let j = 0; j < rawC.length / 5; j++) {
    const x = dC.getUint16(j * 5, true) / 65535, y = dC.getUint16(j * 5 + 2, true) / 65535;
    if (enTel(x, y, .012)) continue; // los puntos del teléfono se dibujan aparte
    const queda = Math.min(1, (1 - y) / .2, (1 - x) / .14); // el antebrazo se apaga hacia los bordes
    if (Math.random() < queda) manoPts.push(j);
  }
  // Centro de la figura (para centrarla en la pantalla): caja de mano + teléfono.
  const celCaja = (() => {
    const xs = [], ys = [];
    for (const j of manoPts) { xs.push(dC.getUint16(j * 5, true) / 65535); ys.push(dC.getUint16(j * 5 + 2, true) / 65535); }
    const q = (v, k) => v.sort((a, b) => a - b)[Math.floor((v.length - 1) * k)];
    const x0 = Math.min(TEL.x0, q(xs, .01)), x1 = Math.max(TEL.x1, q(xs, .99));
    const y0 = Math.min(TEL.y0, q(ys, .005)), y1 = Math.max(TEL.y1, q(ys, .995));
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, alto: y1 - y0 };
  })();
  // Un punto al azar sobre el contorno del teléfono (en unidades del alto).
  const contorno = (() => {
    const X0 = TEL.x0 * CEL_ASP, X1 = TEL.x1 * CEL_ASP, r = TEL.r, lw = X1 - X0 - 2 * r, lh = TEL.y1 - TEL.y0 - 2 * r, arco = Math.PI * r / 2;
    const L = 2 * lw + 2 * lh + 4 * arco;
    const esquinas = [[X1 - r, TEL.y0 + r, -Math.PI / 2], [X1 - r, TEL.y1 - r, 0], [X0 + r, TEL.y1 - r, Math.PI / 2], [X0 + r, TEL.y0 + r, Math.PI]];
    const tramos = [[X0 + r, TEL.y0, 1, 0, lw], [X1, TEL.y0 + r, 0, 1, lh], [X1 - r, TEL.y1, -1, 0, lw], [X0, TEL.y1 - r, 0, -1, lh]];
    return (out) => {
      let d = Math.random() * L;
      for (let k = 0; k < 4; k++) {
        const [x, y, dx, dy, largo] = tramos[k];
        if (d < largo) { out[0] = x + dx * d; out[1] = y + dy * d; break; }
        d -= largo;
        if (d < arco) { const [ex, ey, a0] = esquinas[k], a = a0 + d / r; out[0] = ex + Math.cos(a) * r; out[1] = ey + Math.sin(a) * r; break; }
        d -= arco;
      }
      out[0] = out[0] / CEL_ASP + (Math.random() - .5) * .006 / CEL_ASP; out[1] += (Math.random() - .5) * .006;
    };
  })();
  const tono = (r, g, b) => (r > 200 && g > 200 ? 0 : g > 170 ? 1 : r < 60 ? 3 : 2);

  // ---------- Lienzo ----------
  const nuevoLienzo = () => {
    const c = document.createElement('canvas');
    c.className = 'pt-lienzo';
    c.setAttribute('aria-hidden', 'true');
    // Estilo en línea: el lienzo solo existe si este módulo arrancó.
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
    return c;
  };
  // WebGL si se puede; si no, 2D (en un lienzo nuevo: uno que ya pidió WebGL no da 2D).
  // Se crea en el arranque, en su propia tarea (pedir el contexto WebGL tarda).
  let cv = null, pintor = null;
  function crearLienzo() {
    cv = nuevoLienzo();
    pintor = pintorGL(cv);
    if (!pintor) { cv = nuevoLienzo(); pintor = pintor2D(cv); }
    document.body.prepend(cv);
  }
  // Si los shaders no compilaron, el mismo lienzo pasa a 2D (uno nuevo en su lugar).
  function revisarPintor() {
    if (!pintor.comprobar || pintor.comprobar()) return;
    const nuevo = nuevoLienzo();
    nuevo.style.zIndex = cv.style.zIndex;
    cv.replaceWith(nuevo);
    cv = nuevo;
    pintor = pintor2D(cv);
    pintor.tam(W, H, DPR);
  }

  let N, P, W, H, DPR, movil, FORMAS = {}, anclas = [], finZona = Infinity;
  let senPh = null; // seno de la fase de cada partícula (fijo)
  // Arreglos de las partículas en variables propias (se renuevan en crear):
  // evita buscar P.<campo> dentro de los ciclos de cada cuadro.
  let pHal, pSp, pPh, pHr, pHa, pClaro, halF, halH, pSinProf;

  // Crea las partículas en tareas chicas (con 16 000, todo junto pasaba de
  // 80 ms con CPU 4×). Arma todo aparte y lo cambia de golpe al final: el
  // cuadro nunca ve partículas a medio crear. Al terminar llama a listo().
  let creacion = 0;
  function crear(listo) {
    const yo = ++creacion, n = cuantas(), F = () => new Float32Array(n);
    const p = {
      z: F(), tz: F(), claro: new Uint8Array(n), col: new Uint8Array(n), hal: new Uint8Array(n), hr: F(), ha: F(), u: F(),
      hx: F(), hy: F(), ph: F(), sp: F(), dl: F(), x: F(), y: F(), f: F(), ox: F(), oy: F(), k: new Uint8Array(n),
    };
    // b: brillo de cada punto en su figura (orilla 1, relleno B_RELLENO)
    const logo = { x: F(), y: F() }, manos = { x: F(), y: F(), c: new Uint8Array(n), l: F() };
    const cristal = { x: F(), y: F(), c: new Uint8Array(n), b: F() }, manoCel = { x: F(), y: F(), c: new Uint8Array(n), b: F() };
    const palabraF = { x: F(), y: F(), c: new Uint8Array(n), b: F() }; // la palabra OBSI sola (etapa del logo)
    const sPh = F(), hF = F(), hH = F(), formas = { logo, cristal, manos, manoCel, palabra: palabraF };
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    const iso = [];
    const palabra = []; // la palabra OBSI (etapa del logo y logo chico de la pantalla del celular)
    for (let j = 0; j < TOTAL; j++) (dv.getUint16(j * 7 + 2, true) / 1000 < .66 ? iso : palabra).push(j); // cristal: solo el isotipo
    const punto = [0, 0];
    // Mano con celular: contorno hasta .3, logo hasta Q_LOGO, puntos sueltos hasta Q_LOGO + .01;
    // con pocas partículas (celular) el logo se lleva una parte mayor para que se lea.
    const Q_LOGO = n < 10000 ? .44 : .38;
    // Con peso en las orillas: isotipo, palabra, manos y la mano del celular; el
    // cristal con aristas (líneas de puntos y, de relleno, solo el interior del
    // isotipo). Las listas se barajan en su propia tarea (ver pasos).
    let tIso, tPal, tCel, tArista, tIsoDentro;
    const repartir = () => {
      tIso = repartidor(iso, BL); tPal = repartidor(palabra, BL); tCel = repartidor(manoPts, BC);
      tArista = rawA && repartidor(rango(rawA.length / 4), null);
      tIsoDentro = rawA && repartidor(iso.filter((j) => !BL || !esBorde(BL, j)), null);
    };
    const llenar = (a, b) => {
      for (let i = a; i < b; i++) {
        const o = (i % TOTAL) * 7, ex = i >= TOTAL ? .004 : 0;
        logo.x[i] = dv.getUint16(o, true) / 1000 + (Math.random() - .5) * ex;
        logo.y[i] = dv.getUint16(o + 2, true) / 1000 + (Math.random() - .5) * ex;
        p.col[i] = tono(raw[o + 4], raw[o + 5], raw[o + 6]);
        // manos: los mismos puntos, brillo y colores de la demo (sin reparto de orilla)
        const om = (i % TOTAL_M) * 5, em = i >= TOTAL_M ? .0015 : 0, lum = rawM[om + 4] / 255;
        manos.x[i] = dvM.getUint16(om, true) / 65535 + (Math.random() - .5) * em;
        manos.y[i] = dvM.getUint16(om + 2, true) / 65535 + (Math.random() - .5) * em * 5;
        manos.c[i] = lum > .8 ? 0 : lum > .6 ? 1 : 2; // luces blancas, medios tonos azul claro, sombras azul
        manos.l[i] = lum;
        p.z[i] = Math.random(); // profundidad: 0 lejos, 1 cerca
        p.hx[i] = Math.random() < .65 ? .5 + g() * .34 : Math.random();
        p.hy[i] = Math.random();
        p.ph[i] = Math.random() * 6.283; p.sp[i] = .5 + Math.random(); p.dl[i] = Math.random();
        p.claro[i] = Math.random() < .6 ? 0 : 1; p.u[i] = Math.random();
        p.hal[i] = Math.random() < .25 ? 1 : 0; p.hr[i] = .03 + Math.pow(Math.random(), 2.2) * .5; p.ha[i] = Math.random() * 6.283;
        p.x[i] = -1e4;
        if (tArista && Math.random() < ARISTA) { // cristal: aristas densas y claras (hielo y destello)
          const k = tArista() * 4, ea = tArista.repetido ? .004 : .0015;
          cristal.x[i] = dA.getUint16(k, true) / 65535 + (Math.random() - .5) * ea;
          cristal.y[i] = dA.getUint16(k + 2, true) / 65535 + (Math.random() - .5) * ea;
          cristal.c[i] = Math.random() < .6 ? 0 : 1; cristal.b[i] = 1;
        } else if (tArista) { // relleno del cristal: tenue, en los tonos del isotipo
          const j = tIsoDentro();
          cristal.x[i] = dv.getUint16(j * 7, true) / 1000 + (Math.random() - .5) * .006;
          cristal.y[i] = dv.getUint16(j * 7 + 2, true) / 1000 / .66 + (Math.random() - .5) * .006;
          cristal.c[i] = tono(raw[j * 7 + 4], raw[j * 7 + 5], raw[j * 7 + 6]); cristal.b[i] = .32;
        } else { // sin aristas en los datos: orilla del isotipo en hielo y destello; relleno en sus tonos
          const j = tIso(), ec = tIso.borde && !tIso.repetido ? .003 : .006;
          cristal.x[i] = dv.getUint16(j * 7, true) / 1000 + (Math.random() - .5) * ec;
          cristal.y[i] = dv.getUint16(j * 7 + 2, true) / 1000 / .66 + (Math.random() - .5) * ec;
          cristal.c[i] = tIso.borde ? (Math.random() < .5 ? 0 : 1) : tono(raw[j * 7 + 4], raw[j * 7 + 5], raw[j * 7 + 6]);
          cristal.b[i] = tIso.borde ? 1 : B_RELLENO;
        }
        const jp = tPal(), ep = tPal.repetido ? 1 : .5;
        palabraF.x[i] = dv.getUint16(jp * 7, true) / 1000 + (Math.random() - .5) * .004 * ep;
        palabraF.y[i] = (dv.getUint16(jp * 7 + 2, true) / 1000 - .66) / .34 + (Math.random() - .5) * .008 * ep;
        palabraF.c[i] = tPal.borde ? 0 : tono(raw[jp * 7 + 4], raw[jp * 7 + 5], raw[jp * 7 + 6]);
        palabraF.b[i] = tPal.borde ? 1 : .7; // OBSI, con un poco más de brillo que las otras figuras
        // Mano con celular: las del halo, siempre en la mano (así contorno y pantalla quedan nítidos).
        const parteCel = p.hal[i] ? 1 : Math.random();
        if (parteCel < .3) { // contorno del teléfono: denso y claro
          contorno(punto);
          manoCel.x[i] = punto[0]; manoCel.y[i] = punto[1]; manoCel.c[i] = 0; manoCel.b[i] = 1;
        } else if (parteCel < Q_LOGO) { // logo OBSI chico, centrado en la pantalla (más puntos en la palabra, para que se lea)
          const de = Math.random() < .7 ? palabra : iso, q = de[(Math.random() * de.length) | 0], lh = .3, lw = lh * 493 / 702 / CEL_ASP;
          manoCel.x[i] = (TEL.x0 + TEL.x1) / 2 + (dv.getUint16(q * 7, true) / 1000 - .5) * lw;
          manoCel.y[i] = (TEL.y0 + TEL.y1) / 2 + (dv.getUint16(q * 7 + 2, true) / 1000 - .5) * lh;
          manoCel.c[i] = tono(raw[q * 7 + 4], raw[q * 7 + 5], raw[q * 7 + 6]); manoCel.b[i] = 1;
        } else if (parteCel < Q_LOGO + .01) { // unos pocos puntos sueltos en la pantalla
          manoCel.x[i] = TEL.x0 + .03 / CEL_ASP + Math.random() * (TEL.x1 - TEL.x0 - .06 / CEL_ASP);
          manoCel.y[i] = TEL.y0 + .03 + Math.random() * (TEL.y1 - TEL.y0 - .06);
          manoCel.c[i] = 3; manoCel.b[i] = .6;
        } else { // la mano: un tono más tenue que el teléfono, con su orilla marcada
          const k = tCel() * 5, e = tCel.repetido ? .004 : 0, l = rawC[k + 4] / 255;
          manoCel.x[i] = dC.getUint16(k, true) / 65535 + (Math.random() - .5) * e;
          manoCel.y[i] = dC.getUint16(k + 2, true) / 65535 + (Math.random() - .5) * e;
          manoCel.c[i] = tCel.borde ? (l > .58 ? 1 : 2) : l > .8 ? 2 : 3;
          manoCel.b[i] = tCel.borde ? .78 : B_RELLENO;
        }
        sPh[i] = Math.sin(p.ph[i]);
        // cuánto brilla en una forma: las del halo, menos (hH); y, salvo en las
        // manos, las del frente (z cerca de 1) más (hF) y más grandes (tz)
        hH[i] = p.hal[i] ? .55 - p.hr[i] * .5 : 1;
        hF[i] = hH[i] * (.6 + .4 * p.z[i]);
        p.tz[i] = tamProf(p.z[i]);
      }
    };
    const TROZO = 2000;
    const pasos = [repartir];
    for (let a = 0; a < n; a += TROZO) pasos.push(() => llenar(a, Math.min(n, a + TROZO)));
    pasos.push(() => { formas.anillo = anillo(n); }, () => { formas.hoja = hoja(n); });
    for (const k in datos.ICONOS) pasos.push(() => { formas[k] = icono(datos.ICONOS[k], n, BOR && BOR.ICONOS[k]); });
    pasos.push(() => { // el cambio, de golpe
      N = n; P = p; FORMAS = formas; senPh = sPh; halF = hF; halH = hH; pSinProf = new Uint8Array(n);
      ({ hal: pHal, sp: pSp, ph: pPh, hr: pHr, ha: pHa, claro: pClaro } = P);
      DA = nuevosDestinos(); DB = nuevosDestinos(); SI = new Float32Array(N);
      figuras.length = 0;
    });
    // qué partícula va a qué parte, una composición por tarea
    pasos.push(() => { for (const a of anclas) for (const comp of a.etapas) pasos.push(() => partes(comp)); if (listo) pasos.push(listo); });
    const correr = (k) => {
      if (yo !== creacion) return; // ya empezó otra creación (cambio de tamaño)
      pasos[k]();
      if (k + 1 < pasos.length) setTimeout(() => correr(k + 1), 0);
    };
    correr(0);
  }


  // Qué partícula va a qué parte, para todas las etapas, una composición por
  // tarea (al medir de nuevo): así ningún cuadro de la escena carga con armarlo.
  function prepararPartes() {
    if (!P) return;
    for (const a of anclas) for (const comp of a.etapas) setTimeout(() => partes(comp), 0);
  }

  function medir() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; movil = esCelular();
    pintor.tam(W, H, DPR);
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
    const cr = m ? Math.min(W * .34, H * .2) : H * .22;
    const mw = m ? W * 1.8 : Math.min(W * 1.02, H * 1.9), mh = mw / MANOS_ASP;
    // Centro vertical: cristal y manos quedan a la mitad del espacio libre,
    // entre las frases de arriba y el borde de abajo (o la barra de WhatsApp
    // en celular). Del centro (cy) a la mitad de la figura hay (cr·.12 + mh·.5) / 2.
    const textos = seccion.querySelector('.escena-manos__textos'), barra = document.querySelector('.barra-movil');
    const arriba = textos ? textos.offsetTop + textos.offsetHeight : H * .2;
    const rb = barra && getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect() : null;
    const abajo = rb && rb.height ? rb.top : H;
    const cx = W * .5, cy = (arriba + abajo) / 2 - (cr * .12 + mh * .5) / 2;
    // Mano con celular: entera en el espacio libre (con aire) y centrada; su
    // alto visible es celCaja.alto de la caja.
    const celAl = Math.min((abajo - arriba) * .9 / celCaja.alto, W * .92 / CEL_ASP);
    const yDedos = cy + cr * .62 + mh * .16; // las puntas de los dedos quedan bajo el cristal
    const manos = parte('manos', W / 2, yDedos - mh * .16, mw, mh, 0, .66, { halo: .05, barrido: 1 });
    const ic = m ? W * .17 : Math.min(W * .085, H * .15), rx = m ? W * .4 : W * .24, ry = rx * .26;
    const orb = (k) => parte(['app', 'web', 'engrane'][k], cx, cy, ic, ic, .8 + k * .0667, .8 + (k + 1) * .0667, { orb: { k, rx, ry, cx, cy }, inclina: 1 });
    // Logo: cristal y OBSI arriba y las manos abajo, con aire entre la palabra y
    // las puntas de los dedos (nunca se enciman); todo junto, a la mitad del espacio libre.
    // En esta etapa las manos giran un poco desde el antebrazo (pEsc) y las palmas
    // bajan cerca de 3 % del ancho: también tiene que caber, sin cortarse abajo.
    const aire = H * .06, visM = mh * (MANOS_ABAJO - MANOS_ARRIBA) + mw * .03;
    const la = Math.min(m ? H * .3 : H * .38, (abajo - arriba) * .96 - aire - visM);
    const arriba3 = (arriba + abajo) / 2 - (la + aire + visM) / 2;
    const manosLogo = parte('manos', W / 2, arriba3 + la + aire + mh * (.5 - MANOS_ARRIBA), mw, mh, 0, .66, { halo: .05, barrido: 1 });
    anclas.push({ tipo: 'escena', top: a.top, alto: a.h, brillo: { cx, cy, r: cr * .95 }, etapas: [
      [parte('cristal', cx, cy, cr * .91, cr, .66, 1, { inclina: 1, halo: .5 })],
      [manos, parte('cristal', cx, cy, cr * .91, cr, .66, 1, { inclina: 1, halo: .5 })],
      [manos, parte('cristal', cx, cy, cr * .8, cr * .88, .66, .76, { inclina: 1, halo: .5 }), parte('anillo', cx, cy, rx * 2.1, rx * 2.1, .76, .8, { inclina: 1 }), orb(0), orb(1), orb(2)],
      // Logo: el mismo cristal nítido de las etapas anteriores donde va el
      // isotipo (arriba, .66 del alto del logo) y la palabra OBSI debajo.
      // El cristal es más grande aquí: más puntos y halo más corto, para que no se vea como nube.
      [manosLogo, parte('cristal', cx, arriba3 + la * .33, la * 493 / 702, la * .66, .66, .9, { inclina: 1, halo: .45 }),
        parte('palabra', cx, arriba3 + la * .83, la * 493 / 702, la * .34, .9, 1, { inclina: 1, halo: .3 })],
      [parte('manoCel', W / 2 + (.5 - celCaja.cx) * celAl * CEL_ASP, (arriba + abajo) / 2 + (.5 - celCaja.cy) * celAl, celAl * CEL_ASP, celAl, 0, .8, { halo: .1, barrido: 1 })],
    ] });
    // 3) Fin de la zona con nube: el final de Servicios.
    const serv = document.getElementById('servicios');
    finZona = serv ? abs(serv).top + serv.offsetHeight : Infinity;
    figuras.length = 0;
    prepararPartes();
  }

  // ---------- Estado ----------
  const cur = { x: -1e4, y: -1e4, activo: false, pulso: 0 };
  const incl = { x: 0, y: 0 }; // inclinación suave del cristal hacia el cursor
  let t = 0, prev = 0, corriendo = false, limpio = true, lienzoEncima = false, maxF = 0;
  let sep = 0, sepS = 0, pEsc = 0, ultimoScroll = 0, velScroll = 0, syPrev = scrollY, pasoActual = -1;
  let hojaT0 = null, conHoja = false, cursorT = -9;
  let asentarT0 = -1, asentarK = 0, quietaAntes = true, escenaVisible = false;
  // Respiración en reposo: respA va de 0 a 1 con el scroll quieto y la escena a
  // la vista (fuera de vista, o con menos movimiento, se queda en 0).
  let respA = 0, respEsc = 1, respLuz = 1;
  // Dibujo: claves 0..NK-1 (color × nivel); NK = fuera de la pantalla (no se dibuja).
  const NK = PALETA.length * NIV;
  const TAM_CLAVE = Float32Array.from({ length: NK }, (_, k) => tamNivel(k % NIV)); // lado por nivel de cada clave
  let ordX = null, ordY = null, ordK = null, ordS = null;
  const cuenta = new Int32Array(NK + 2), inicio = new Int32Array(NK + 2);
  // Destinos de las dos figuras del cuadro y avance de cada partícula entre ellas.
  let DA = null, DB = null, SI = null;
  const nuevosDestinos = () => ({ x: new Float32Array(N), y: new Float32Array(N), c: new Int8Array(N), l: new Uint8Array(N), b: new Float32Array(N) });
  const figuras = []; // menos movimiento: posiciones de cada etapa, ya calculadas

  // ---------- Destino de cada partícula ----------
  // Una composición es una lista de partes (forma + caja). Para no repetir en
  // cada partícula lo que solo depende del cuadro, cada cuadro arma un "plan"
  // por parte (caja ya movida, giros de las manos, inclinación) y cada
  // partícula sabe de antemano a qué parte va (depende solo de su u).
  function partes(comp) {
    if (comp.idxU === P.u) return comp.idx;
    const idx = new Int8Array(N), u = P.u, cuantos = new Int32Array(comp.length);
    for (let i = 0; i < N; i++) {
      let k = -1;
      for (let j = 0; j < comp.length; j++) if (u[i] >= comp[j].desde && u[i] < comp[j].hasta) { k = j; break; }
      idx[i] = k;
      if (k >= 0) cuantos[k]++;
    }
    // y la lista de partículas de cada parte (para recorrerlas de corrido)
    const listas = comp.map((_, k) => new Int32Array(cuantos[k])), pos = new Int32Array(comp.length);
    for (let i = 0; i < N; i++) if (idx[i] >= 0) listas[idx[i]][pos[idx[i]]++] = i;
    comp.idx = idx;
    comp.listas = listas;
    comp.idxU = u;
    return idx;
  }

  function planear(comp, oy) {
    // Todos los planes con los mismos campos y en el mismo orden: V8 los lee rápido.
    const lado0 = () => ({ l: 0, fase: 0, pvx: 0, pvy: 0, cgy: 1, sgy: 0, cgx: 1, sgx: 0, cs: 1, sn: 0, zoom: 1, sepX: 0, resp: 0 });
    const plan = comp.plan || (comp.plan = comp.map(() => ({
      sx: null, sy: null, c: null, l: null, b: null, esc: 1, x0: 0, y0: 0, an: 0, al: 0, tipo: 0, halo: 0, logo: false, barrido: 0,
      ia: 0, ix0: 0, ixk: 0, iy0: 0, iyk: 0, rc: 1, rs: 0, izq: lado0(), der: lado0(),
    })));
    const bpos = ((t * .22) % 1.7) - .35; // barrido de luz cada pocos segundos
    for (let k = 0; k < comp.length; k++) {
      const p = comp[k], q = plan[k], S = FORMAS[p.forma];
      let x0 = p.x0, y0 = p.y0;
      if (p.orb) { const o = p.orb, an = t * .5 + o.k * 2.094; x0 = o.cx + Math.cos(an) * o.rx - p.ancho / 2; y0 = o.cy + Math.sin(an) * o.ry - p.alto / 2; }
      q.sx = S.x; q.sy = S.y; q.c = S.c || null; q.l = S.l || null; q.b = S.b || null;
      q.esc = p.forma === 'manos' || p.forma === 'hoja' ? 1 : respEsc; // las manos ya respiran a su modo
      q.x0 = x0; q.y0 = y0 + oy; q.an = p.ancho; q.al = p.alto;
      q.tipo = p.forma === 'manos' ? 1 : p.forma === 'hoja' ? 2 : 0;
      q.halo = p.alto * (p.halo || 1);
      q.logo = p.forma === 'logo';
      q.barrido = p.barrido ? bpos : NaN;
      q.ia = p.inclina && Math.abs(incl.x) + Math.abs(incl.y) > 1e-4 ? 1 : 0;
      q.ix0 = incl.x * 28; q.ixk = p.alto * incl.x * .18; q.iy0 = incl.y * 16; q.iyk = p.ancho * incl.y * .12;
      if (p.rot) { q.rc = Math.cos(p.rot); q.rs = Math.sin(p.rot); }
      if (q.tipo === 1) {
        // Cada mano gira un poco desde su antebrazo, respira con su propio ritmo
        // y los dedos flotan más que el brazo. Los giros dependen solo del lado.
        const lado = (L, l) => {
          const fase = l > 0 ? 2.1 : 0;
          const th = -l * (sepS * .28 + Math.sin(t * .42 + fase) * .022 + pEsc * .06);
          const gy = l * (Math.sin(t * .33 + fase) * .09 + pEsc * .1), gx = Math.sin(t * .27 + fase + 1) * .07 - pEsc * .05;
          L.l = l; L.fase = fase;
          L.pvx = x0 + (l < 0 ? 0 : p.ancho); L.pvy = y0 + oy + p.alto * .5; // pivote en el antebrazo
          L.cgy = Math.cos(gy); L.sgy = Math.sin(gy); L.cgx = Math.cos(gx); L.sgx = Math.sin(gx);
          L.cs = Math.cos(th); L.sn = Math.sin(th); L.zoom = 1 + pEsc * .06;
          L.sepX = l * sepS * W * .45; L.resp = Math.sin(t * .6 + fase) * 4;
          return L;
        };
        lado(q.izq, -1);
        lado(q.der, 1);
      }
    }
    return plan;
  }

  // Destinos de una composición, parte por parte: cada ciclo recorre solo las
  // partículas de esa parte, con los datos del cuadro ya en variables locales.
  // Escribe en D: x, y, color (-1 = su color del logo), luz (barrido o destello)
  // y brillo (orilla o relleno; -1 en las manos: brillo 1 sin profundidad, como en la demo).
  // modo 0: todas; 1: las que aún no llegan a la otra figura (SI < 1);
  // 2: las que ya salieron hacia esta figura (SI > 0).
  function destinos(comp, plan, D, modo) {
    const dx_ = D.x, dy_ = D.y, dc = D.c, dl = D.l, db = D.b;
    for (let k = 0; k < comp.length; k++) {
      const q = plan[k], lista = comp.listas[k], n = lista.length;
      const SX = q.sx, SY = q.sy, QC = q.c, QL = q.l, QB = q.b, tipo = q.tipo, logo = q.logo;
      const x0 = q.x0, y0 = q.y0, an = q.an, al = q.al, halo = q.halo, esc = q.esc;
      const ia = q.ia, ix0 = q.ix0, ixk = q.ixk, iy0 = q.iy0, iyk = q.iyk;
      const barr = q.barrido, hayBarr = barr === barr, rc = q.rc, rs = q.rs;
      const ccx = x0 + an / 2, ccy = y0 + al / 2, Li = q.izq, Ld = q.der, tDedos = t * 1.1, tDest = t * 2.3, tPolvo = t * .08;
      for (let j = 0; j < n; j++) {
        const i = lista[j];
        if (modo === 1 ? SI[i] >= 1 : modo === 2 && SI[i] <= 0) continue;
        const sx = SX[i], syy = SY[i], hal = pHal[i], w = t * .35 * pSp[i] + pPh[i];
        let x = x0 + sx * an, y = y0 + syy * al;
        if (tipo === 2) { // la hoja va girada como en el HTML
          const ex = x - ccx, ey = y - ccy;
          x = ccx + ex * rc - ey * rs; y = ccy + ex * rs + ey * rc;
        } else if (tipo === 1) {
          const L = sx < .5 ? Li : Ld;
          const prof = (QL[i] - .55) * al * 1.1; // giro 3D sutil: el brillo hace de profundidad
          const pvx = L.pvx, pvy = L.pvy;
          const ex = (x - pvx) * L.cgy + prof * L.sgy, ey = (y - pvy) * L.cgx + prof * L.sgx;
          const lejos = (sx < .5 ? sx : 1 - sx) * 2; // 0 en el brazo, 1 en las puntas
          const cs = L.cs, sn = L.sn, zoom = L.zoom;
          x = pvx + (ex * cs - ey * sn) * zoom + L.sepX;
          y = pvy + (ex * sn + ey * cs) * zoom + L.resp + sen(tDedos + sx * 9 + L.fase) * 2.5 * lejos;
          // polvo que se desprende de las puntas de los dedos
          if (hal && Math.abs(sx - .5) < .14) { const v = tPolvo * pSp[i] + pPh[i], d = v - Math.floor(v); x += L.l * d * 40; y -= d * 50; }
        }
        else if (esc !== 1) { x = ccx + (x - ccx) * esc; y = ccy + (y - ccy) * esc; } // respiración
        if (ia) { x += ix0 + (syy - .5) * ixk; y += iy0 - (sx - .5) * iyk; }
        if (hal && tipo === 0) {
          const r = pHr[i] * halo, ang = pHa[i] + sen(w * .6) * .5;
          x += cos(ang) * r + sen(w) * 8; y += sen(ang) * r + cos(w) * 8;
        } else { x += sen(w * 1.7) * 1.2; y += cos(w * 1.3) * 1.2; }
        // barrido de luz y destellos sueltos
        let luz = 0;
        if (hayBarr) { const dd = (sx + syy * .35) - barr; if (dd > -.05 && dd < .02) luz = 1; }
        if (QC && sen(tDest + pPh[i] * 37) > .985) luz = 1;
        dx_[i] = x; dy_[i] = y; dl[i] = luz; db[i] = QB ? QB[i] : tipo === 1 ? -1 : 1; // -1: manos, sin profundidad
        dc[i] = tipo === 2 ? 2 + pClaro[i] : logo ? -1 : QC ? QC[i] : pClaro[i];
      }
    }
  }

  function marcarPaso(paso) {
    if (paso === pasoActual) return;
    pasos.forEach((el, k) => el.classList.toggle('pt-on', k === paso));
    pasoActual = paso;
  }

  function brillo(A, alfa, oy = 0) {
    if (!A.brillo || alfa < .05) return;
    const b = A.brillo;
    pintor.brillo(b.cx + incl.x * 28, b.cy + oy + incl.y * 16, b.r, alfa);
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
    // Al soltar un scroll rápido, la etapa y todas las partículas llegan a la
    // figura en ASENTAR ms con la curva del sitio: en cada cuadro les queda
    // (1 - curva(k)) de lo que les faltaba al empezar, aunque el destino se mueva.
    if (quieta && !quietaAntes && escenaVisible) { asentarT0 = now; asentarK = 0; }
    if (!quieta) asentarT0 = -1;
    quietaAntes = quieta;
    let queda = -1; // fracción de la distancia que queda este cuadro (-1: sin asentar)
    if (asentarT0 >= 0) {
      const k = clamp((now - asentarT0) / (ASENTAR * lento)), r0 = 1 - curvaSitio(asentarK);
      queda = r0 > 1e-6 ? (1 - curvaSitio(k)) / r0 : 0;
      asentarK = k;
      if (k >= 1) asentarT0 = -1;
    }
    // Avance suavizado: aunque bajes rápido, la secuencia se ve completa, y al
    // soltar el scroll la forma termina de armarse en la etapa más cercana.
    const avanzar = (a, rawV, n) => {
      if (a.vS === undefined) a.vS = rawV;
      const obj = quieta ? Math.round(rawV) : rawV;
      a.vS = queda >= 0 ? obj + (a.vS - obj) * queda : a.vS + (obj - a.vS) * kV;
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
    escenaVisible = !!A && A.tipo === 'escena' && F > .5; // para el asentado del cuadro siguiente
    respA += ((escenaVisible && quieta ? 1 : 0) - respA) * (1 - Math.exp(-dt * 1.5));
    const fase = sen(t * 1.4); // un ciclo cada ~4.5 s
    respEsc = 1 + RESPIRA * respA * fase;
    respLuz = 1 - .06 * respA * (.5 - .5 * fase); // más grande, más brillante
    sepS += (sep - sepS) * (1 - Math.exp(-dt * 2.2));

    // Nube: nace al terminar de caer la hoja y se apaga al llegar a Proceso.
    const nubeT = hojaT0 === null ? 0 : conHoja ? entre(HOJA_ENCIMA - .2, HOJA_ENCIMA + .8, t - hojaT0) : entre(0, 1.1, t - hojaT0);
    const zona = 1 - entre(-.1, .5, (sy + H - finZona) / H);
    const aNube = (movil ? .22 : .28) * nubeT * zona, aLogo = .95 * respLuz;

    const encima = conHoja && t - hojaT0 < HOJA_ENCIMA;
    if (encima !== lienzoEncima) { lienzoEncima = encima; cv.style.zIndex = encima ? '40' : '-1'; }

    // Nada a la vista: se limpia una vez y el bucle se detiene.
    if (aNube < .004 && F < .004 && maxF < .01) {
      if (!limpio) { pintor.limpiar(); limpio = true; }
      corriendo = false;
      return false;
    }
    limpio = false;

    // Durante el scroll, más fuerza hacia la figura (siguen más de cerca su destino).
    const FH = H * 1.4, invFH = 1 / FH, seguir = 1 - Math.exp(-dt * (quieta ? 5.5 : 9)), lejosK = 1 - Math.exp(-dt * (quieta ? 9 : 14));
    const asen = queda >= 0 ? 1 - queda : -1;
    const usarCursor = cur.activo || cur.pulso > 0;
    const R = cur.pulso > 0 ? 140 : 110, R2 = R * R, RA = 190, RA2 = RA * RA, vuelta = Math.exp(-dt * 4);
    if (cur.pulso > 0) cur.pulso = Math.max(0, cur.pulso - dt * 2.5);
    // El empujón del cursor se desvanece solo; sin cursor en 2 s ya no hay nada que mover.
    if (usarCursor) cursorT = t;
    const empujes = t - cursorT < 2;
    const lleno = F >= 1; // con la forma del todo a la vista, cada partícula ya entró
    const hojaCae = A && A.tipo === 'hoja';
    const hojaY0 = hojaCae ? A.etapas[0][0].y0 + oy : 0, hojaAl = hojaCae ? A.etapas[0][0].alto : 1;
    // Con la mezcla en 0 o en 1 (scroll quieto en una etapa) cada partícula va
    // a una sola figura: se calcula una vez (el resultado es el mismo).
    let dos = false, iA = null, iB = null;
    if (A) {
      const uno = eA === eB || s <= 0 || s >= 1;
      const cA = A.etapas[uno && s >= 1 && eA !== eB ? eB : eA];
      iA = partes(cA);
      if (!uno) {
        const cB = A.etapas[eB];
        iB = partes(cB); dos = true;
        // En la transición, la partícula que ya llegó (SI = 1) o que no ha
        // salido (SI = 0) solo necesita una figura.
        const dl = P.dl;
        for (let i = 0; i < N; i++) SI[i] = suave(clamp((s - dl[i] * .3) / .7));
        destinos(cB, planear(cB, oy), DB, 2);
      }
      destinos(cA, planear(cA, oy), DA, dos ? 1 : 0);
    }
    const { x: px, y: py, f: pf, ox: pox, oy: poy, k: pk, z: pz, hx, hy, dl: pdl, col: pcol } = P;
    const sp = pSp, ph = pPh;
    const ax_ = DA.x, ay_ = DA.y, ac_ = DA.c, al_ = DA.l, ab_ = DA.b, bx_ = DB.x, by_ = DB.y, bc_ = DB.c, bl_ = DB.l, bb_ = DB.b;
    const ix = incl.x, iy = incl.y, yMax = H + 4;
    cuenta.fill(0);
    let mf = 0;

    for (let i = 0; i < N; i++) {
      let si = 0, inA = false, inB = false;
      if (A) {
        si = dos ? SI[i] : 0;
        inA = iA[i] >= 0 && si < 1;
        inB = dos ? iB[i] >= 0 && si > 0 : inA;
      }
      let tx, ty, m = 0, color = -1, luzX = 0, nx = 0, ny = 0, bri = 1;
      // Con la forma del todo a la vista, el lugar en la nube solo cuenta si
      // la partícula le falta a alguna de las dos figuras.
      const sinNube = lleno && !hojaCae && px[i] > -9e3 && (inA || si >= 1) && (!dos || inB || si <= 0);
      if (sinNube && !dos) {
        // Ya en una figura completa y quieta.
        tx = ax_[i]; ty = ay_[i]; m = 1; color = ac_[i]; luzX = al_[i]; bri = ab_[i];
      } else {
        if (!sinNube) {
          const z = pz[i], w = t * .35 * sp[i] + ph[i];
          nx = hx[i] * W + sen(w) * 16 - ix * (z - .4) * 40;
          // módulo con Math.floor: el % con decimales es una llamada lenta en V8
          ny = hy[i] * FH - sy * (.15 + z * .3) + t * (10 + z * 16);
          ny = ny - Math.floor(ny * invFH) * FH - H * .2 - iy * (z - .4) * 24;
        }
        tx = nx; ty = ny;
        if (inA || inB) {
          const ax = inA ? ax_[i] : nx, ay = inA ? ay_[i] : ny;
          let lx = ax, ly = ay;
          if (dos) {
            const bx = inB ? bx_[i] : nx, by = inB ? by_[i] : ny;
            lx = ax + (bx - ax) * si; ly = ay + (by - ay) * si;
            m = (inA ? 1 - si : 0) + (inB ? si : 0);
            color = si < .5 ? (inA ? ac_[i] : bc_[i]) : (inB ? bc_[i] : ac_[i]);
            luzX = si < .5 ? (inA ? al_[i] : 0) : (inB ? bl_[i] : 0);
            bri = si < .5 ? (inA ? ab_[i] : bb_[i]) : (inB ? bb_[i] : ab_[i]);
          } else { m = 1; color = ac_[i]; luzX = al_[i]; bri = ab_[i]; }
          // la hoja se deshace de arriba hacia abajo (el retraso depende de la altura del punto)
          const ff = hojaCae
            ? suave(clamp((F - (1 - (clamp((ly - hojaY0) / hojaAl) * .7 + pdl[i] * .3)) * .6) / .4))
            : lleno ? 1 : suave(clamp((F - pdl[i] * .35) / .65));
          const arco = si > 0 && si < 1 || ff < 1 ? (si * (1 - si) * 4 * 30 + ff * (1 - ff) * 4 * 30) * senPh[i] : 0;
          tx = nx + (lx - nx) * ff + arco; ty = ny + (ly - ny) * ff; m *= ff;
        }
      }
      let fx = pf[i];
      if (px[i] < -9e3) { px[i] = hojaCae ? tx : nx; py[i] = hojaCae ? ty : ny; }
      else if (m === 0 && fx < .01 && Math.abs(ty - py[i]) > H * .7) { px[i] = tx; py[i] = ty; }
      else {
        const ex = tx - px[i], ey = ty - py[i];
        const kk = asen >= 0 ? asen : ex * ex + ey * ey > 6400 ? lejosK : seguir;
        px[i] += ex * kk; py[i] += ey * kk;
      }
      // La hoja empieza ya armada sobre el papel (sin fundido de entrada).
      fx = hojaCae && fx === 0 && m > .99 ? 1 : fx + (m - fx) * (asen >= 0 ? asen : seguir);
      pf[i] = fx;
      if (fx > mf) mf = fx;

      if (empujes) { pox[i] *= vuelta; poy[i] *= vuelta; }
      if (usarCursor) {
        const dx = px[i] + pox[i] - cur.x, dy = py[i] + poy[i] - cur.y, d2 = dx * dx + dy * dy;
        if (fx > .5 || cur.pulso > 0) {
          if (d2 < R2 && d2 > 1) { const d = Math.sqrt(d2), e = (1 - d / R) * 260 * dt * (cur.pulso > 0 ? 3 * cur.pulso : 1); pox[i] += dx / d * e; poy[i] += dy / d * e; }
        } else if (d2 < RA2 && d2 > 400) { const d = Math.sqrt(d2), e = (1 - d / RA) * 90 * dt; pox[i] -= dx / d * e; poy[i] -= dy / d * e; }
      }
      // nivel de opacidad: de la nube (0) a la forma (NIV - 1)
      const c = luzX && fx > .5 ? 0 : color >= 0 && fx > .3 ? color : pcol[i];
      const sinProf = bri < 0; // manos: sin el brillo ni el tamaño de la profundidad
      const nivel = (fx * (sinProf ? -bri * halH[i] : bri * halF[i]) * NIV) | 0, yv = py[i] + poy[i];
      pSinProf[i] = sinProf ? 1 : 0;
      const key = yv < -4 || yv > yMax ? NK : luzX && fx > .5 ? NIV - 1 : c * NIV + (nivel < NIV - 1 ? nivel : NIV - 1);
      pk[i] = key;
      cuenta[key + 1]++;
    }
    maxF = mf;

    pintor.limpiar();
    if (A && A.tipo === 'escena') brillo(A, F * (eB === 4 ? 1 - s : eA === 4 ? 0 : 1), oy);
    dibujar(aNube, aLogo);
    return true;
  }

  // Dibujo por lotes, por color y nivel de opacidad. El ciclo de cuadro() ya
  // contó cuántas van en cada clave; aquí se acomodan las posiciones por clave
  // (counting sort) y el pintor las recibe en orden.
  const alfasNube = new Float32Array(NIV);
  function dibujar(aNube, aLogo) {
    if (!ordX || ordX.length !== N) { ordX = new Float32Array(N); ordY = new Float32Array(N); ordK = new Float32Array(N); ordS = new Float32Array(N); }
    const { k: pk, x: px, y: py, ox: pox, oy: poy, tz } = P;
    for (let k = 1; k <= NK; k++) cuenta[k] += cuenta[k - 1];
    inicio.set(cuenta);
    for (let i = 0; i < N; i++) {
      const key = pk[i];
      if (key === NK) continue;
      const j = inicio[key]++;
      ordX[j] = px[i] + pox[i]; ordY[j] = py[i] + poy[i]; ordK[j] = key; ordS[j] = pSinProf[i] ? TAM_CLAVE[key] : TAM_CLAVE[key] * tz[i];
    }
    for (let l = 0; l < NIV; l++) alfasNube[l] = aNube + (aLogo - aNube) * l / (NIV - 1);
    pintor.puntos(ordX, ordY, ordK, ordS, cuenta, cuenta[NK], alfasNube, 0);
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
    const porClave = Array.from({ length: NK }, () => []);
    const comp = a.etapas[e], idx = partes(comp);
    destinos(comp, planear(comp, 0), DA, 0);
    // clave = color × nivel; el nivel sale del brillo (orilla o relleno), como con movimiento
    for (let i = 0; i < N; i++) {
      if (idx[i] < 0) continue;
      const b = DA.b[i], c = DA.c[i] < 0 ? P.col[i] : DA.c[i], l = Math.min(NIV - 1, ((b < 0 ? -b * halH[i] : b * halF[i]) * NIV) | 0);
      porClave[c * NIV + l].push(i);
    }
    // ya ordenadas por clave, como las pide el pintor
    const n = porClave.reduce((t, l) => t + l.length, 0), X = new Float32Array(n), Y = new Float32Array(n), K = new Float32Array(n), S = new Float32Array(n);
    const lim = new Int32Array(NK + 2);
    let j = 0;
    porClave.forEach((lista, key) => {
      lim[key] = j;
      const tl = tamNivel(key % NIV);
      for (const i of lista) { X[j] = DA.x[i]; Y[j] = DA.y[i]; K[j] = key; S[j] = DA.b[i] < 0 ? tl : tl * P.tz[i]; j++; }
    });
    lim[NK] = j;
    figuras[e] = { X, Y, K, S, lim, n };
    return figuras[e];
  }

  const alfasQuieto = new Float32Array(NIV);
  function pintarFigura(a, e, oy, alfa) {
    if (alfa < .01) return;
    if (e < 4) brillo(a, alfa, oy);
    const fg = figura(a, e);
    for (let l = 0; l < NIV; l++) alfasQuieto[l] = .95 * alfa * (.3 + .7 * l / (NIV - 1));
    pintor.puntos(fg.X, fg.Y, fg.K, fg.S, fg.lim, fg.n, alfasQuieto, oy);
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
      if (!limpio) { pintor.limpiar(); limpio = true; }
      return false;
    }
    limpio = false;
    const k = clamp((now - fundido.t0) / (FUNDIDO * lento));
    pintor.limpiar();
    if (k < 1 && fundido.antes >= 0) pintarFigura(a, fundido.antes, oy, 1 - k);
    pintarFigura(a, fundido.actual, oy, fundido.antes >= 0 ? k : 1);
    return k < 1;
  }

  // ---------- Arranque ----------
  // En tareas separadas (ninguna llega a 50 ms con CPU 4×): lienzo y contexto;
  // medir; crear las partículas por partes (ver crear); revisar los shaders.
  setTimeout(() => {
    crearLienzo();
    setTimeout(() => {
      medir();
      crear(arrancar);
    }, 0);
  }, 0);

  function arrancar() {
    revisarPintor();
    if (quieto) {
      alHacerScroll(() => pintarQuieto());
      pintarQuieto();
      // Las figuras de las cinco etapas se calculan de una en una, en tareas
      // chicas: al cambiar de etapa solo se dibujan y el fundido no se retrasa.
      const escena = anclas.find((x) => x.tipo === 'escena');
      [0, 1, 2, 3, 4].forEach((e, k) => setTimeout(() => figura(escena, e), 60 * (k + 1)));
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
        const seguir = () => { if (quieto) { fundido.actual = -1; pintarQuieto(); } else despertar(); };
        if (cuantas() !== n) crear(seguir); else seguir();
      }, 150);
    });
  }
}
