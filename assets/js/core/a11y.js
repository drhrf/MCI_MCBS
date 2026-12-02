/* a11y.js — preferências de movimento, anúncios para leitores de tela
 * e pequenos utilitários de foco.
 */

const consultaMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Verdadeiro quando o sistema pede menos animação. */
export function movimentoReduzido() {
  return consultaMovimento.matches;
}

/** Avisa quando a preferência de movimento muda. */
export function aoMudarMovimento(fn) {
  if (typeof consultaMovimento.addEventListener === 'function') {
    consultaMovimento.addEventListener('change', () => fn(consultaMovimento.matches));
  } else if (typeof consultaMovimento.addListener === 'function') {
    consultaMovimento.addListener(() => fn(consultaMovimento.matches));
  }
}

/** Duração efetiva de uma animação, respeitando a preferência do sistema. */
export function duracao(ms) {
  return movimentoReduzido() ? 0 : ms;
}

let regiaoAnuncios = null;

function obterRegiao() {
  if (regiaoAnuncios && document.body.contains(regiaoAnuncios)) return regiaoAnuncios;
  regiaoAnuncios = document.getElementById('anuncios');
  if (!regiaoAnuncios) {
    regiaoAnuncios = document.createElement('div');
    regiaoAnuncios.id = 'anuncios';
    regiaoAnuncios.className = 'visualmente-oculto';
    regiaoAnuncios.setAttribute('aria-live', 'polite');
    regiaoAnuncios.setAttribute('aria-atomic', 'true');
    document.body.appendChild(regiaoAnuncios);
  }
  return regiaoAnuncios;
}

/**
 * Anuncia uma mensagem curta para leitores de tela.
 * Mensagens repetidas são limpas antes para voltarem a ser anunciadas.
 */
export function anunciar(texto) {
  const regiao = obterRegiao();
  regiao.textContent = '';
  window.setTimeout(() => {
    regiao.textContent = texto;
  }, 60);
}

/** Move o foco para um elemento, útil depois de mostrar feedback. */
export function focar(elemento) {
  if (!elemento) return;
  if (!elemento.hasAttribute('tabindex')) elemento.setAttribute('tabindex', '-1');
  elemento.focus({ preventScroll: false });
}
