// Genera, fuera de línea, dos datos de la animación de partículas y los escribe
// en js/animaciones/particulas-datos.js (y particulas-datos-mas.js):
//
//  · BORDES: un bit por punto (1 = en la orilla de su silueta), en el orden de
//    los datos: LOGO (isotipo y palabra por separado), CEL y los ICONOS. Las
//    manos no llevan: van como en la demo, con su volumen por dentro. Sale
//    igual cada vez (no usa azar).
//  · ARISTAS (con --aristas): 4000 puntos sobre las aristas y caras del isotipo
//    real (assets/logo/obsi-isotipo.png), sacados de su alfa con líneas de un
//    pixel, en la caja del cristal. Usa azar: cada corrida da otra muestra,
//    equivalente.
//
// Uso (desde la raíz del repo; Node 22 y Google Chrome):
//   node herramientas/particulas/gen-bordes.mjs --vista /tmp/bordes.png   solo revisar
//   node herramientas/particulas/gen-bordes.mjs --escribir                 BORDES
//   python3 servidor.py   (en otra terminal, para --aristas)
//   node herramientas/particulas/gen-bordes.mjs --aristas --escribir       BORDES y ARISTAS
// Ajustes opcionales en la variable CFG (JSON), por ejemplo
//   CFG='{"manos":[300,1],"aristas":[0.035,0.08,4000]}'
//   rejilla: [celdas a lo ancho, grosor de la orilla en celdas];
//   aristas: [fuerza mínima, fuerza tope, cantidad de puntos].
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { lanzar, esperar } from './cdp.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(AQUI, '../../js/animaciones');
const SERVIDOR = process.env.SERVIDOR || 'http://127.0.0.1:8765';
const arg = process.argv.slice(2), conAristas = arg.includes('--aristas'), escribir = arg.includes('--escribir');
const vista = arg.includes('--vista') ? arg[arg.indexOf('--vista') + 1] : null;
const cfg = JSON.parse(process.env.CFG || '{}');
const c = (k, def) => cfg[k] || def;

const d = await import(`file://${DIR}/particulas-datos.js?${Date.now()}`);
const m = await import(`file://${DIR}/particulas-datos-mas.js?${Date.now()}`);

// Orillas con una rejilla: celdas ocupadas, cierre (dilatar + erosionar) para
// tapar huecos del muestreo, y distancia (en celdas) a la celda vacía más cercana.
// caja = false: el borde de la imagen no cuenta como orilla (el antebrazo sigue fuera de cuadro).
function bordes(P, asp, G, T, caja = true) {
  const Gw = G, Gh = Math.max(4, Math.round(G / asp)), C = Gw * Gh;
  const cel = P.map(([x, y]) => Math.min(Gh - 1, Math.max(0, Math.floor(y * Gh))) * Gw + Math.min(Gw - 1, Math.max(0, Math.floor(x * Gw))));
  let M = new Uint8Array(C); for (const k of cel) M[k] = 1;
  const vecinos = (src, op) => { const o = new Uint8Array(C);
    for (let y = 0; y < Gh; y++) for (let x = 0; x < Gw; x++) { let v = op === 'max' ? 0 : 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; const s = X < 0 || Y < 0 || X >= Gw || Y >= Gh ? 0 : src[Y * Gw + X]; v = op === 'max' ? Math.max(v, s) : Math.min(v, s); }
      o[y * Gw + x] = v; } return o; };
  M = vecinos(vecinos(M, 'max'), 'min');
  for (const k of cel) M[k] = 1;
  const D = new Int32Array(C).fill(1e9), cola = [];
  for (let i = 0; i < C; i++) if (!M[i]) { D[i] = 0; cola.push(i); }
  if (caja) for (let y = 0; y < Gh; y++) for (let x = 0; x < Gw; x++) if (M[y * Gw + x] && (x === 0 || y === 0 || x === Gw - 1 || y === Gh - 1)) { const i = y * Gw + x; if (D[i] > 1) { D[i] = 1; cola.push(i); } }
  for (let q = 0; q < cola.length; q++) { const i = cola[q], x = i % Gw, y = (i / Gw) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= Gw || Y >= Gh) continue; const j = Y * Gw + X; if (D[j] > D[i] + 1) { D[j] = D[i] + 1; cola.push(j); } } }
  return cel.map((k) => (D[k] <= T ? 1 : 0));
}
const bits = (flags) => { const b = Buffer.alloc(Math.ceil(flags.length / 8)); flags.forEach((f, i) => { if (f) b[i >> 3] |= 1 << (i & 7); }); return b.toString('base64'); };
const pts = (b64, paso, esc) => { const B = Buffer.from(b64, 'base64'), o = []; for (let j = 0; j < B.length / paso; j++) o.push([B.readUInt16LE(j * paso) / esc, B.readUInt16LE(j * paso + 2) / esc]); return o; };

const LOGO = pts(d.LOGO, 7, 1000);
const CEL = pts(d.CEL, 5, 65535).concat(pts(m.CEL, 5, 65535));
// Logo: isotipo (y < .66 del alto) y palabra con su propia rejilla (la palabra tiene trazos delgados).
const iso = [], pal = [];
LOGO.forEach((p, j) => (p[1] < .66 ? iso : pal).push(j));
const fLogo = new Array(LOGO.length).fill(0);
const [gI, tI] = c('iso', [56, 1]), [gP, tP] = c('pal', [150, 1]), [gC, tC] = c('cel', [110, 1]), [gK, tK] = c('icono', [48, 1]);
bordes(iso.map((j) => [LOGO[j][0], LOGO[j][1] / .66]), 493 / (702 * .66), gI, tI).forEach((f, k) => { fLogo[iso[k]] = f; });
bordes(pal.map((j) => [LOGO[j][0], (LOGO[j][1] - .66) / .34]), 493 / (702 * .34), gP, tP).forEach((f, k) => { fLogo[pal[k]] = f; });
const fCel = bordes(CEL, .642, gC, tC, false);
const fIco = {}, icoPts = {};
for (const k in d.ICONOS) { icoPts[k] = pts(d.ICONOS[k], 4, 65535); fIco[k] = bordes(icoPts[k], 1, gK, tK); }
const pct = (f) => (100 * f.reduce((a, b) => a + b, 0) / f.length).toFixed(0) + ' %';
console.log('orilla: isotipo', pct(iso.map((j) => fLogo[j])), '· palabra', pct(pal.map((j) => fLogo[j])), '· cel', pct(fCel), '·', Object.keys(fIco).map((k) => k + ' ' + pct(fIco[k])).join(' '));

// Pixeles RGBA de una imagen del sitio, leídos con Chrome (hace falta el servidor local).
async function pixeles(ruta) {
  const b = await lanzar();
  try {
    await b.send('Page.navigate', { url: `${SERVIDOR}/${ruta}` }); await esperar(800);
    const r = await b.evalJs(`(async () => { const im = new Image(); im.src = location.href; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
      return { w: c.width, h: c.height, b64: btoa(s) }; })()`);
    return { w: r.w, h: r.h, d: Buffer.from(r.b64, 'base64') };
  } finally { b.cerrar(); }
}

// Mapa de aristas desde el alfa del isotipo: crestas (líneas claras) y gradiente (cambio de cara).
function mapaAristas({ w, h, d: px }, R = 4) {
  const N = w * h, A = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = px[i * 4 + 3] / 255;
  const caja = (src, R) => { const t = new Float32Array(N), o = new Float32Array(N), k = 2 * R + 1;
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -R; x < w + R; x++) { const xa = Math.min(w - 1, Math.max(0, x + R)), xs = Math.min(w - 1, Math.max(0, x - R - 1)); s += src[y * w + xa]; if (x - R - 1 >= -R) s -= src[y * w + xs]; if (x >= 0 && x < w) t[y * w + x] = s / k; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -R; y < h + R; y++) { const ya = Math.min(h - 1, Math.max(0, y + R)), ys = Math.min(h - 1, Math.max(0, y - R - 1)); s += t[ya * w + x]; if (y - R - 1 >= -R) s -= t[ys * w + x]; if (y >= 0 && y < h) o[y * w + x] = s / k; } }
    return o; };
  const A1 = caja(A, 1), Ab = caja(A, R), E = new Float32Array(N);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, a = (dx, dy) => A1[i + dy * w + dx];
    const gx = (a(1, -1) + 2 * a(1, 0) + a(1, 1)) - (a(-1, -1) + 2 * a(-1, 0) + a(-1, 1));
    const gy = (a(-1, 1) + 2 * a(0, 1) + a(1, 1)) - (a(-1, -1) + 2 * a(0, -1) + a(1, -1));
    E[i] = Math.max(Math.max(0, A1[i] - Ab[i]), Math.hypot(gx, gy) / 4);
  }
  return { A, E };
}

// Aristas del cristal: pixeles del mapa que son máximo local (líneas de un pixel),
// con peso acotado para que las líneas tenues del interior pesen casi igual que el contorno.
let aristas = null;
if (conAristas) {
  const img = await pixeles('assets/logo/obsi-isotipo.png'), { w, h } = img, { A, E } = mapaAristas(img);
  const [U, TOPE, K] = c('aristas', [.035, .08, 4000]);
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A[y * w + x] > .16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // caja del isotipo en los puntos del cristal (x del logo, y del logo / .66)
  const xs = iso.map((j) => LOGO[j][0]).sort((a, b) => a - b), ys = iso.map((j) => LOGO[j][1] / .66).sort((a, b) => a - b);
  const bx0 = xs[0], bx1 = xs.at(-1), by0 = ys[0], by1 = ys.at(-1);
  const cand = [], peso = [], pasos = [1, w, w + 1, w - 1];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, e = E[i];
    if (e < U || A[i] <= .08) continue;
    if (!pasos.some((p) => e > E[i - p] && e >= E[i + p])) continue;
    cand.push(i); peso.push(Math.min(1, e / TOPE));
  }
  const acum = []; let s = 0; for (const p of peso) acum.push(s += p);
  const out = Buffer.alloc(K * 4);
  for (let k = 0; k < K; k++) {
    const r = Math.random() * s; let lo = 0, hi = acum.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (acum[md] < r) lo = md + 1; else hi = md; }
    const i = cand[lo], px = i % w + Math.random(), py = Math.floor(i / w) + Math.random();
    const X = bx0 + (px - x0) / (x1 - x0) * (bx1 - bx0), Y = by0 + (py - y0) / (y1 - y0) * (by1 - by0);
    out.writeUInt16LE(Math.round(Math.min(1, Math.max(0, X)) * 65535), k * 4); out.writeUInt16LE(Math.round(Math.min(1, Math.max(0, Y)) * 65535), k * 4 + 2);
  }
  aristas = out;
  console.log('aristas:', K, 'puntos de', cand.length, 'pixeles de línea');
}

if (escribir) {
  const nC = Buffer.from(d.CEL, 'base64').length / 5; // puntos de CEL en particulas-datos.js (7000: bytes completos)
  const bloque = (obj) => `export const BORDES = {\n${Object.entries(obj).map(([k, v]) => typeof v === 'string' ? `  ${k}: '${v}',` : `  ${k}: {\n${Object.entries(v).map(([a, b]) => `    ${a}: '${b}',`).join('\n')}\n  },`).join('\n')}\n};\n`;
  const poner = (f, txt, nombre) => { let s = fs.readFileSync(f, 'utf8'); const re = new RegExp(`(// [^\\n]*\\n)*export const ${nombre} = [\\s\\S]*?\\n(};|';)\\n`); s = re.test(s) ? s.replace(re, txt) : s + txt; fs.writeFileSync(f, s); };
  const comBordes = `// BORDES (generado fuera de línea): un bit por punto, 1 = en la orilla de su\n// silueta (LOGO: isotipo y palabra por separado; las manos no llevan). Se reparten con peso en las\n// orillas: contorno denso y brillante, relleno tenue.\n`;
  poner(`${DIR}/particulas-datos.js`, comBordes + bloque({ LOGO: bits(fLogo), CEL: bits(fCel.slice(0, nC)), ICONOS: Object.fromEntries(Object.entries(fIco).map(([k, f]) => [k, bits(f)])) }), 'BORDES');
  poner(`${DIR}/particulas-datos-mas.js`, `// BORDES de los puntos extra (mismo formato que en particulas-datos.js).\n` + bloque({ CEL: bits(fCel.slice(nC)) }), 'BORDES');
  if (aristas) poner(`${DIR}/particulas-datos.js`, `// ARISTAS (generado fuera de línea): las aristas y caras del isotipo real\n// (assets/logo/obsi-isotipo.png, desde su alfa) en la caja del cristal:\n// x, y (uint16 de 0 a 65535), 4 bytes por punto (${aristas.length / 4}).\nexport const ARISTAS = '${aristas.toString('base64')}';\n`, 'ARISTAS');
  console.log('escrito en', path.relative(process.cwd(), DIR));
}

// Vista previa: cada figura con su orilla en claro y el relleno en azul (y las aristas sobre el isotipo).
if (vista) {
  const sets = [
    { nom: 'isotipo', p: iso.map((j) => [LOGO[j][0], LOGO[j][1] / .66]), f: iso.map((j) => fLogo[j]), w: 300, h: 300 * (702 * .66) / 493 },
    { nom: 'palabra', p: pal.map((j) => [LOGO[j][0], (LOGO[j][1] - .66) / .34]), f: pal.map((j) => fLogo[j]), w: 400, h: 400 * (702 * .34) / 493 },
    { nom: 'cel', p: CEL, f: fCel, w: 300, h: 300 / .642 },
    ...Object.keys(fIco).map((k) => ({ nom: k, p: icoPts[k], f: fIco[k], w: 200, h: 200 })),
  ];
  const A = aristas || (d.ARISTAS && Buffer.from(d.ARISTAS, 'base64'));
  if (A) { const a = []; for (let k = 0; k < A.length / 4; k++) a.push([A.readUInt16LE(k * 4) / 65535, A.readUInt16LE(k * 4 + 2) / 65535]); sets.splice(1, 0, { nom: 'aristas', p: a, f: a.map(() => 1), w: 300, h: 300 * (702 * .66) / 493 }); }
  const html = `<body style="margin:0;background:#071228;color:#9BB0CC;font:12px sans-serif"><div id=r style="display:flex;flex-wrap:wrap;gap:14px;padding:10px;width:1320px"></div><script>
  const S = ${JSON.stringify(sets)};
  for (const s of S) { const d = document.createElement('div'); d.textContent = s.nom; const c = document.createElement('canvas'); c.width = s.w * 2; c.height = s.h * 2; c.style.width = s.w + 'px'; c.style.display = 'block'; d.appendChild(c); r.appendChild(d);
    const x = c.getContext('2d'); x.scale(2, 2);
    s.p.forEach(([a, b], i) => { x.globalAlpha = s.f[i] ? .95 : .5; x.fillStyle = s.f[i] ? '#EAF3FA' : '#3380BA'; x.fillRect(a * s.w, b * s.h, 1.3, 1.3); }); }
  </script></body>`;
  const tmp = path.join(os.tmpdir(), 'bordes-vista.html');
  fs.writeFileSync(tmp, html);
  const b = await lanzar();
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1340, height: 900, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url: `file://${tmp}` }); await esperar(800);
  const { data } = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(vista, Buffer.from(data, 'base64')); b.cerrar();
  console.log('vista:', vista);
}
process.exit(0);
