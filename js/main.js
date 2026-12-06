// main.js solo busca las animaciones activas y las arranca.
//
// Una animación se activa con data-anim="<nombre>" en el HTML. Por cada nombre
// distinto se importa js/animaciones/<nombre>.js y se llama a su función
// iniciar(elementos). Un elemento puede tener varias: data-anim="a b".
//
// Si un módulo falla al cargar, se quita su nombre de data-anim: así su CSS
// (que siempre se escribe con [data-anim~="<nombre>"]) deja de aplicar y el
// contenido se queda visible en su estado final.

const porNombre = new Map();

for (const el of document.querySelectorAll('[data-anim]')) {
  for (const nombre of el.dataset.anim.trim().split(/\s+/)) {
    if (!porNombre.has(nombre)) porNombre.set(nombre, []);
    porNombre.get(nombre).push(el);
  }
}

function desactivar(nombre, elementos) {
  for (const el of elementos) {
    el.dataset.anim = el.dataset.anim.split(/\s+/).filter((n) => n !== nombre).join(' ');
  }
}

for (const [nombre, elementos] of porNombre) {
  import(`./animaciones/${nombre}.js`)
    .then((modulo) => modulo.iniciar(elementos))
    .catch((error) => {
      console.warn(`[anim] "${nombre}" no arrancó:`, error);
      desactivar(nombre, elementos);
    });
}
