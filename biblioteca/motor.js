export function criarMotor({
  canvas,
  largura = 800,
  altura = 600,
  atualizar = () => {},
  desenhar = () => {},
  aoRedimensionar,
}) {
  if (!canvas) {
    throw new Error('criarMotor precisa receber um elemento canvas.');
  }

  const contexto = canvas.getContext('2d');
  if (!contexto) {
    throw new Error('Canvas 2D não é suportado neste navegador.');
  }

  let rodando = false;
  let idQuadro = 0;
  let ultimoTempo = 0;

  function ajustarTamanho() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.aspectRatio = `${largura} / ${altura}`;
    contexto.setTransform(dpr, 0, 0, dpr, 0, 0);
    aoRedimensionar?.({ largura, altura, dpr });
  }

  function quadro(tempoAgora) {
    if (!rodando) return;

    const delta =
      ultimoTempo === 0
        ? 0
        : Math.min((tempoAgora - ultimoTempo) / 1000, 0.05);
    ultimoTempo = tempoAgora;

    const tempo = tempoAgora / 1000;
    atualizar(delta, tempo);

    contexto.save();
    contexto.clearRect(0, 0, largura, altura);
    desenhar(contexto, delta, tempo);
    contexto.restore();

    idQuadro = requestAnimationFrame(quadro);
  }

  function iniciar() {
    if (rodando) return;
    rodando = true;
    ultimoTempo = 0;
    ajustarTamanho();
    idQuadro = requestAnimationFrame(quadro);
  }

  function parar() {
    rodando = false;
    cancelAnimationFrame(idQuadro);
  }

  ajustarTamanho();

  return {
    iniciar,
    parar,
    contexto,
    largura,
    altura,
    get rodando() {
      return rodando;
    },
  };
}
