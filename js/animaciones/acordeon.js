// Preguntas · acordeón: cada respuesta abre y cierra por su cuenta
// (abrir una no cierra las otras). El "+" gira a "×".
// Peso: media. La altura se anima con grid-template-rows (excepción anotada en
// el CSS: recalcula layout), pero es corta, solo al tocar y en un bloque chico.
//
// Se pone data-anim="acordeon" en el contenedor .preguntas.
// Sin JS (o si este módulo falla) todas las respuestas quedan abiertas.
// El estado cerrado lo pinta el CSS desde el primer cuadro (.js), así no hay
// salto de página ni animación al arrancar; aquí solo se ajusta aria-expanded
// y se encienden las transiciones (.ac-listo).

export function iniciar(listas) {
  for (const lista of listas) {
    for (const pregunta of lista.querySelectorAll('.pregunta')) {
      const boton = pregunta.querySelector('.pregunta__boton');
      if (!boton) continue;
      boton.setAttribute('aria-expanded', 'false');
      boton.addEventListener('click', () => {
        const abrir = boton.getAttribute('aria-expanded') !== 'true';
        boton.setAttribute('aria-expanded', String(abrir));
        pregunta.classList.toggle('ac-abierta', abrir);
      });
    }
    lista.classList.add('ac-listo');
  }
}
