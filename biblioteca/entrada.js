const TECLAS_PADRAO_BLOQUEADAS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export function criarEntrada(
  canvas,
  { largura = canvas?.clientWidth || 1, altura = canvas?.clientHeight || 1 } = {},
) {
  if (!canvas) {
    throw new Error('criarEntrada precisa receber um elemento canvas.');
  }

  const teclas = new Set();
  const ouvintesTecla = new Map();
  const ponteiro = {
    x: 0,
    y: 0,
    dentro: false,
    pressionado: false,
    botao: 0,
  };

  function ignorarEvento(evento) {
    const alvo = evento.target;
    return (
      alvo instanceof HTMLElement &&
      (alvo.isContentEditable ||
        alvo.tagName === 'INPUT' ||
        alvo.tagName === 'TEXTAREA' ||
        alvo.tagName === 'SELECT')
    );
  }

  function aoPressionarTecla(evento) {
    if (ignorarEvento(evento)) return;
    if (TECLAS_PADRAO_BLOQUEADAS.has(evento.code)) {
      evento.preventDefault();
    }
    if (evento.repeat) return;

    teclas.add(evento.code);
    const ouvintes = ouvintesTecla.get(evento.code);
    if (ouvintes) {
      for (const ouvinte of [...ouvintes]) ouvinte(evento);
    }
    const todos = ouvintesTecla.get('*');
    if (todos) {
      for (const ouvinte of [...todos]) ouvinte(evento);
    }
  }

  function aoSoltarTecla(evento) {
    teclas.delete(evento.code);
  }

  function limparTeclas() {
    teclas.clear();
    ponteiro.pressionado = false;
  }

  function atualizarPonteiro(evento) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    ponteiro.x = ((evento.clientX - rect.left) / rect.width) * largura;
    ponteiro.y = ((evento.clientY - rect.top) / rect.height) * altura;
    ponteiro.dentro =
      ponteiro.x >= 0 &&
      ponteiro.x <= largura &&
      ponteiro.y >= 0 &&
      ponteiro.y <= altura;
  }

  function aoMoverPonteiro(evento) {
    atualizarPonteiro(evento);
  }

  function aoPressionarPonteiro(evento) {
    atualizarPonteiro(evento);
    ponteiro.pressionado = true;
    ponteiro.botao = evento.button;
    canvas.setPointerCapture?.(evento.pointerId);
  }

  function aoSoltarPonteiro(evento) {
    atualizarPonteiro(evento);
    ponteiro.pressionado = false;
  }

  function aoSairPonteiro() {
    ponteiro.dentro = false;
    ponteiro.pressionado = false;
  }

  function aoPressionar(codigo, callback) {
    if (!ouvintesTecla.has(codigo)) ouvintesTecla.set(codigo, new Set());
    ouvintesTecla.get(codigo).add(callback);
    return () => ouvintesTecla.get(codigo)?.delete(callback);
  }

  function pressionada(codigo) {
    return teclas.has(codigo);
  }

  window.addEventListener('keydown', aoPressionarTecla);
  window.addEventListener('keyup', aoSoltarTecla);
  window.addEventListener('blur', limparTeclas);
  canvas.addEventListener('pointermove', aoMoverPonteiro);
  canvas.addEventListener('pointerdown', aoPressionarPonteiro);
  canvas.addEventListener('pointerup', aoSoltarPonteiro);
  canvas.addEventListener('pointercancel', aoSoltarPonteiro);
  canvas.addEventListener('pointerleave', aoSairPonteiro);

  function destruir() {
    window.removeEventListener('keydown', aoPressionarTecla);
    window.removeEventListener('keyup', aoSoltarTecla);
    window.removeEventListener('blur', limparTeclas);
    canvas.removeEventListener('pointermove', aoMoverPonteiro);
    canvas.removeEventListener('pointerdown', aoPressionarPonteiro);
    canvas.removeEventListener('pointerup', aoSoltarPonteiro);
    canvas.removeEventListener('pointercancel', aoSoltarPonteiro);
    canvas.removeEventListener('pointerleave', aoSairPonteiro);
    teclas.clear();
    ouvintesTecla.clear();
  }

  return {
    teclas,
    ponteiro,
    pressionada,
    aoPressionar,
    limpar: limparTeclas,
    destruir,
  };
}
