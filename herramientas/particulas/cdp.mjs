// Mini cliente de Chrome DevTools sin dependencias (Node 22: WebSocket global).
// Lo usa gen-bordes.mjs para leer los pixeles del isotipo y para la vista previa.
// Chrome: la ruta de macOS por omisión; en otro sistema, la variable CHROME.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function lanzar() {
  const perfil = mkdtempSync(join(tmpdir(), 'chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    proc.stderr.on('data', (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) res(m[1]);
    });
    setTimeout(() => rej(new Error('Chrome no arrancó')), 15000);
  });
  const port = new URL(wsUrl).port;
  const lista = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pagina = lista.find((t) => t.type === 'page');
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pend = new Map();
  const oyentes = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pend.has(msg.id)) {
      const { res, rej } = pend.get(msg.id); pend.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    } else if (msg.method) {
      for (const fn of oyentes.get(msg.method) || []) fn(msg.params);
    }
  });
  // Cada orden tiene 30 s: si Chrome deja de responder, la prueba falla en vez de colgarse.
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    const t = setTimeout(() => { pend.delete(i); rej(new Error(`Chrome no respondió a ${method} en 30 s`)); }, 30000);
    pend.set(i, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const on = (m, fn) => { if (!oyentes.has(m)) oyentes.set(m, []); oyentes.get(m).push(fn); };
  const off = (m) => oyentes.delete(m);
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval error');
    return r.result.value;
  };
  const cerrar = () => { try { ws.close(); } catch {} proc.kill(); };
  await send('Page.enable'); await send('Runtime.enable');
  return { send, on, off, evalJs, cerrar };
}

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
