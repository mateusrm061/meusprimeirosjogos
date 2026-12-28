const W = 720;
const H = 960;

const CAMPO = { x: 40, y: 52, w: 640, h: 856 };
const GOL = { x1: 282, x2: 438, yTop: 50, yBottom: 908 };
const ZONA_ASSIST_Y = 475;

const TIME_AZUL_BASE = [
  { x: 360, y: 865, n: 1, gk: true },
  { x: 130, y: 720, n: 2 },
  { x: 270, y: 738, n: 3 },
  { x: 450, y: 738, n: 4 },
  { x: 590, y: 720, n: 6 },
  { x: 170, y: 565, n: 8 },
  { x: 360, y: 590, n: 10 },
  { x: 550, y: 565, n: 5 },
  { x: 160, y: 380, n: 11 },
  { x: 360, y: 412, n: 9 },
  { x: 560, y: 380, n: 7 },
];

const TIME_VERMELHO_BASE = [
  { x: 360, y: 86, n: 1, gk: true },
  { x: 130, y: 230, n: 2 },
  { x: 275, y: 215, n: 3 },
  { x: 445, y: 215, n: 4 },
  { x: 590, y: 230, n: 6 },
  { x: 130, y: 400, n: 8 },
  { x: 285, y: 410, n: 5 },
  { x: 435, y: 410, n: 7 },
  { x: 590, y: 400, n: 11 },
  { x: 280, y: 630, n: 9 },
  { x: 440, y: 630, n: 10 },
];

const CANVAS = document.querySelector('#tela');
const ctx = CANVAS.getContext('2d');
CANVAS.width = W;
CANVAS.height = H;

const elGols = document.querySelector('#gols');
const elTentGol = document.querySelector('#tentativas-gol');
const elTentPasse = document.querySelector('#tentativas-passe');
const elTentAssist = document.querySelector('#tentativas-assistencia');
const fimJogo = document.querySelector('#fim-jogo');
const fimIcone = document.querySelector('#fim-icone');
const fimTitulo = document.querySelector('#fim-titulo');
const fimTexto = document.querySelector('#fim-texto');
const fimResumo = document.querySelector('#fim-resumo');
const btnReiniciar = document.querySelector('#btn-reiniciar');

const azul = TIME_AZUL_BASE.map((jogador) => ({ ...jogador }));
const vermelho = TIME_VERMELHO_BASE.map((jogador) => ({ ...jogador }));

const INICIO = {
  gols: 0,
  assistencias: 0,
  tentGol: 5,
  tentPasse: 4,
  tentAssist: 2,
  ativo: 6,
};

const estado = {
  ...INICIO,
  bola: { x: azul[6].x, y: azul[6].y - 18 },
  goleiroX: 360,
  fase: 'jogando',
  mira: null,
  msg: '',
  msgTimer: 0,
};

let animacao = null;
let temporizadores = new Set();
let ultimoQuadro = performance.now();
let tempo = 0;

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function depois(ms, funcao) {
  const id = setTimeout(() => {
    temporizadores.delete(id);
    funcao();
  }, ms);
  temporizadores.add(id);
  return id;
}

function limparTemporizadores() {
  for (const id of temporizadores) clearTimeout(id);
  temporizadores.clear();
}

function atualizarHud() {
  elGols.textContent = String(estado.gols);
  elTentGol.textContent = String(estado.tentGol);
  elTentPasse.textContent = String(estado.tentPasse);
  elTentAssist.textContent = String(estado.tentAssist);
}

function mostrarMensagem(texto, duracao = 1.2) {
  estado.msg = texto;
  estado.msgTimer = duracao;
}

function posicionarBolaNoAtivo() {
  const jogador = azul[estado.ativo];
  estado.bola.x = jogador.x;
  estado.bola.y = jogador.y - 18;
  estado.goleiroX = 360;
  estado.fase = 'jogando';
  estado.mira = null;
}

function reiniciarJogo() {
  limparTemporizadores();
  animacao = null;
  Object.assign(estado, INICIO);
  estado.ativo = INICIO.ativo;
  estado.msg = '';
  estado.msgTimer = 0;
  estado.mira = null;
  estado.fase = 'jogando';
  fimJogo.hidden = true;
  atualizarHud();
  posicionarBolaNoAtivo();
}

function finalizar(resultado) {
  estado.fase = 'fim';
  estado.mira = null;
  limparTemporizadores();
  animacao = null;

  if (resultado === 'vitoria') {
    fimIcone.textContent = '🏆';
    fimTitulo.textContent = 'Vitória!';
    fimTexto.textContent = 'Você fez 2 gols e venceu o jogo!';
  } else if (resultado === 'empate') {
    fimIcone.textContent = '🤝';
    fimTitulo.textContent = 'Empate!';
    fimTexto.textContent = 'Você fez 1 gol. O jogo terminou empatado!';
  } else {
    fimIcone.textContent = '🧤';
    fimTitulo.textContent = 'Não deu...';
    fimTexto.textContent = 'Você não marcou gols desta vez. Tente novamente!';
  }

  fimResumo.textContent =
    `Gols: ${estado.gols} · Assistências: ${estado.assistencias} · Tentativas restantes: ` +
    `${estado.tentGol + estado.tentPasse + estado.tentAssist}`;
  fimJogo.hidden = false;
}

function acabaramAsTentativas() {
  return estado.tentGol <= 0 && estado.tentPasse <= 0 && estado.tentAssist <= 0;
}

function verificarFim() {
  if (estado.gols >= 2) {
    finalizar('vitoria');
    return true;
  }
  if (acabaramAsTentativas()) {
    finalizar(estado.gols === 1 ? 'empate' : 'derrota');
    return true;
  }
  return false;
}

function iniciarAnimacao({ paraX, paraY, duracao, goleiroPara, aoFim }) {
  estado.fase = 'animando';
  animacao = {
    deX: estado.bola.x,
    deY: estado.bola.y,
    paraX,
    paraY,
    goleiroDe: estado.goleiroX,
    goleiroPara: goleiroPara === undefined ? estado.goleiroX : goleiroPara,
    duracao,
    t: 0,
    aoFim,
  };
}

function distanciaPontoSegmento(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const comprimentoQuadrado = dx * dx + dy * dy;
  if (comprimentoQuadrado === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / comprimentoQuadrado;
  t = limitar(t, 0, 1);
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function acharBloqueio(x1, y1, x2, y2, raio = 17) {
  for (const adversario of vermelho) {
    if (adversario.gk) continue;
    const distancia = distanciaPontoSegmento(
      adversario.x,
      adversario.y,
      x1,
      y1,
      x2,
      y2,
    );
    if (distancia <= raio) return adversario;
  }
  return null;
}

function acharCompanheiro(alvo, raio = 60) {
  let melhor = null;
  let menorDistancia = Infinity;
  for (let i = 0; i < azul.length; i += 1) {
    if (i === estado.ativo) continue;
    const jogador = azul[i];
    const distancia = Math.hypot(jogador.x - alvo.x, jogador.y - alvo.y);
    if (distancia <= raio && distancia < menorDistancia) {
      menorDistancia = distancia;
      melhor = { indice: i, jogador };
    }
  }
  return melhor;
}

function estaNaZonaDeAssistencia(jogador) {
  return jogador.y <= ZONA_ASSIST_Y;
}

function avaliarMira(alvo) {
  if (!alvo) return { tipo: 'invalido' };

  if (alvo.y <= CAMPO.y + 145) {
    const alvoX = limitar(alvo.x, CAMPO.x + 12, CAMPO.x + CAMPO.w - 12);
    return {
      tipo: 'chute',
      alvoX,
      alvoY: CAMPO.y - 2,
      dentroDoGol: alvoX >= GOL.x1 + 4 && alvoX <= GOL.x2 - 4,
      valido: true,
    };
  }

  const companheiro = acharCompanheiro(alvo);
  if (companheiro) {
    const assistencia =
      estado.tentAssist > 0 && estaNaZonaDeAssistencia(companheiro.jogador);
    return {
      tipo: assistencia ? 'assistencia' : 'passe',
      jogador: companheiro.jogador,
      indice: companheiro.indice,
      alvoX: companheiro.jogador.x,
      alvoY: companheiro.jogador.y - 12,
      valido: true,
    };
  }

  return { tipo: 'invalido', alvoX: alvo.x, alvoY: alvo.y, valido: false };
}

function executarChute(alvoX) {
  if (estado.tentGol <= 0) {
    mostrarMensagem('Você não tem mais tentativas de gol!');
    return;
  }
  estado.tentGol -= 1;
  atualizarHud();

  const destinoX = limitar(alvoX, CAMPO.x + 12, CAMPO.x + CAMPO.w - 12);
  const destinoY = CAMPO.y - 2;
  const dentroDoGol = destinoX >= GOL.x1 + 4 && destinoX <= GOL.x2 - 4;
  const bloqueio = acharBloqueio(
    estado.bola.x,
    estado.bola.y,
    destinoX,
    destinoY,
    17,
  );
  const goleiroAlvoX = 360 + limitar(destinoX - 360, -32, 32);
  const goleiroSalva =
    dentroDoGol && !bloqueio && Math.abs(destinoX - goleiroAlvoX) <= 24;
  const distancia = Math.hypot(
    destinoX - estado.bola.x,
    destinoY - estado.bola.y,
  );
  const duracao = limitar(distancia / 950, 0.38, 0.78);

  iniciarAnimacao({
    paraX: destinoX,
    paraY: destinoY,
    duracao,
    goleiroPara: goleiroAlvoX,
    aoFim: () => {
      estado.fase = 'espera';
      if (dentroDoGol && !bloqueio && !goleiroSalva) {
        estado.gols += 1;
        atualizarHud();
        mostrarMensagem('GOOOL!', 1.5);
        depois(950, () => {
          if (verificarFim()) return;
          estado.ativo = INICIO.ativo;
          posicionarBolaNoAtivo();
        });
        return;
      }

      if (bloqueio) mostrarMensagem('Bloqueado pela defesa!', 1.3);
      else if (!dentroDoGol) mostrarMensagem('Foi pra fora!', 1.3);
      else mostrarMensagem('O goleiro defendeu!', 1.3);

      depois(850, () => {
        if (verificarFim()) return;
        posicionarBolaNoAtivo();
      });
    },
  });
}

function finalizarAssistencia(companheiro) {
  estado.ativo = companheiro.indice;
  estado.bola.x = companheiro.jogador.x;
  estado.bola.y = companheiro.jogador.y - 18;
  mostrarMensagem('Boa assistência! Finalizando...', 1.0);
  estado.fase = 'espera';

  depois(420, () => {
    const lado = Math.random() < 0.5 ? -1 : 1;
    const destinoX = lado < 0 ? GOL.x1 + 12 : GOL.x2 - 12;
    const destinoY = CAMPO.y - 2;
    const bloqueio = acharBloqueio(
      estado.bola.x,
      estado.bola.y,
      destinoX,
      destinoY,
      17,
    );
    const goleiroAlvoX = 360 + limitar(destinoX - 360, -32, 32);
    const goleiroSalva =
      !bloqueio && Math.abs(destinoX - goleiroAlvoX) <= 24;
    const distancia = Math.hypot(
      destinoX - estado.bola.x,
      destinoY - estado.bola.y,
    );
    const duracao = limitar(distancia / 950, 0.36, 0.72);

    iniciarAnimacao({
      paraX: destinoX,
      paraY: destinoY,
      duracao,
      goleiroPara: goleiroAlvoX,
      aoFim: () => {
        estado.fase = 'espera';
        if (!bloqueio && !goleiroSalva) {
          estado.gols += 1;
          estado.assistencias += 1;
          atualizarHud();
          mostrarMensagem('GOLAÇO! Assistência sua!', 1.6);
          depois(1000, () => {
            if (verificarFim()) return;
            estado.ativo = INICIO.ativo;
            posicionarBolaNoAtivo();
          });
          return;
        }

        mostrarMensagem(
          bloqueio ? 'A defesa bloqueou!' : 'O goleiro salvou!',
          1.3,
        );
        depois(850, () => {
          if (verificarFim()) return;
          posicionarBolaNoAtivo();
        });
      },
    });
  });
}

function executarPasse(avaliacao) {
  const assistencia = avaliacao.tipo === 'assistencia';
  if (assistencia) {
    if (estado.tentAssist <= 0) {
      mostrarMensagem('Você não tem mais tentativas de assistência!');
      return;
    }
    estado.tentAssist -= 1;
  } else {
    if (estado.tentPasse <= 0) {
      mostrarMensagem('Você não tem mais tentativas de passe!');
      return;
    }
    estado.tentPasse -= 1;
  }
  atualizarHud();

  const destinoX = avaliacao.jogador.x;
  const destinoY = avaliacao.jogador.y - 12;
  const bloqueio = acharBloqueio(
    estado.bola.x,
    estado.bola.y,
    destinoX,
    destinoY,
    17,
  );
  const distancia = Math.hypot(
    destinoX - estado.bola.x,
    destinoY - estado.bola.y,
  );
  const duracao = limitar(distancia / 900, 0.22, 0.52);

  iniciarAnimacao({
    paraX: destinoX,
    paraY: destinoY,
    duracao,
    aoFim: () => {
      estado.fase = 'espera';
      if (bloqueio) {
        mostrarMensagem('Interceptou o passe!', 1.3);
        depois(850, () => {
          if (verificarFim()) return;
          posicionarBolaNoAtivo();
        });
        return;
      }

      estado.ativo = avaliacao.indice;
      estado.bola.x = avaliacao.jogador.x;
      estado.bola.y = avaliacao.jogador.y - 18;

      if (assistencia) {
        finalizarAssistencia(avaliacao);
      } else {
        mostrarMensagem('Passe certo!', 0.8);
        estado.fase = 'jogando';
        verificarFim();
      }
    },
  });
}

function pontoDoEvento(evento) {
  const retangulo = CANVAS.getBoundingClientRect();
  return {
    x: limitar(((evento.clientX - retangulo.left) / retangulo.width) * W, 0, W),
    y: limitar(((evento.clientY - retangulo.top) / retangulo.height) * H, 0, H),
  };
}

CANVAS.addEventListener('pointerdown', (evento) => {
  if (estado.fase !== 'jogando') return;
  evento.preventDefault();
  if (CANVAS.setPointerCapture) {
    CANVAS.setPointerCapture(evento.pointerId);
  }
  estado.mira = pontoDoEvento(evento);
});

CANVAS.addEventListener('pointermove', (evento) => {
  if (!estado.mira || estado.fase !== 'jogando') return;
  evento.preventDefault();
  estado.mira = pontoDoEvento(evento);
});

CANVAS.addEventListener('pointerup', (evento) => {
  if (!estado.mira || estado.fase !== 'jogando') {
    estado.mira = null;
    return;
  }
  evento.preventDefault();
  const alvo = pontoDoEvento(evento);
  estado.mira = null;
  const avaliacao = avaliarMira(alvo);

  if (avaliacao.tipo === 'chute') {
    executarChute(avaliacao.alvoX);
  } else if (avaliacao.tipo === 'passe' || avaliacao.tipo === 'assistencia') {
    executarPasse(avaliacao);
  } else {
    mostrarMensagem('Mire no gol ou em um companheiro!', 1.2);
  }
});

CANVAS.addEventListener('pointercancel', () => {
  estado.mira = null;
});

btnReiniciar.addEventListener('click', reiniciarJogo);

function retanguloArredondado(x, y, largura, altura, raio) {
  const r = Math.min(raio, largura / 2, altura / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + largura, y, x + largura, y + altura, r);
  ctx.arcTo(x + largura, y + altura, x, y + altura, r);
  ctx.arcTo(x, y + altura, x, y, r);
  ctx.arcTo(x, y, x + largura, y, r);
  ctx.closePath();
}

function desenharCampo() {
  ctx.fillStyle = '#08261c';
  ctx.fillRect(0, 0, W, H);

  const faixas = 8;
  const alturaFaixa = CAMPO.h / faixas;
  for (let i = 0; i < faixas; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#116b45' : '#0f5f3e';
    ctx.fillRect(CAMPO.x, CAMPO.y + i * alturaFaixa, CAMPO.w, alturaFaixa);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 3;
  ctx.strokeRect(CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);

  const meioY = CAMPO.y + CAMPO.h / 2;
  ctx.beginPath();
  ctx.moveTo(CAMPO.x, meioY);
  ctx.lineTo(CAMPO.x + CAMPO.w, meioY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(CAMPO.x + CAMPO.w / 2, meioY, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(CAMPO.x + CAMPO.w / 2, meioY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Áreas e marcas
  const centroX = CAMPO.x + CAMPO.w / 2;
  ctx.strokeRect(180, CAMPO.y, 360, 138);
  ctx.strokeRect(285, CAMPO.y, 150, 62);
  ctx.strokeRect(180, CAMPO.y + CAMPO.h - 138, 360, 138);
  ctx.strokeRect(285, CAMPO.y + CAMPO.h - 62, 150, 62);

  ctx.beginPath();
  ctx.arc(centroX, CAMPO.y + 98, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(centroX, CAMPO.y + CAMPO.h - 98, 5, 0, Math.PI * 2);
  ctx.fill();

  // Arcos das áreas
  ctx.beginPath();
  ctx.arc(centroX, CAMPO.y + 98, 52, Math.PI * 0.35, Math.PI * 0.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centroX, CAMPO.y + CAMPO.h - 98, 52, Math.PI * 1.35, Math.PI * 1.65);
  ctx.stroke();

  // Gols e redes
  const golY = CAMPO.y;
  const fundoGol = golY - 32;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
  ctx.fillRect(GOL.x1, fundoGol, GOL.x2 - GOL.x1, 32);
  ctx.fillRect(GOL.x1, CAMPO.y + CAMPO.h, GOL.x2 - GOL.x1, 32);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  for (let x = GOL.x1 + 12; x < GOL.x2; x += 13) {
    ctx.beginPath();
    ctx.moveTo(x, fundoGol);
    ctx.lineTo(x, golY);
    ctx.moveTo(x, CAMPO.y + CAMPO.h);
    ctx.lineTo(x, CAMPO.y + CAMPO.h + 32);
    ctx.stroke();
  }
  for (let y = fundoGol + 8; y < golY; y += 8) {
    ctx.beginPath();
    ctx.moveTo(GOL.x1, y);
    ctx.lineTo(GOL.x2, y);
    ctx.stroke();
  }
  for (let y = CAMPO.y + CAMPO.h + 8; y < CAMPO.y + CAMPO.h + 32; y += 8) {
    ctx.beginPath();
    ctx.moveTo(GOL.x1, y);
    ctx.lineTo(GOL.x2, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(GOL.x1, golY);
  ctx.lineTo(GOL.x1, fundoGol);
  ctx.lineTo(GOL.x2, fundoGol);
  ctx.lineTo(GOL.x2, golY);
  ctx.moveTo(GOL.x1, CAMPO.y + CAMPO.h);
  ctx.lineTo(GOL.x1, CAMPO.y + CAMPO.h + 32);
  ctx.lineTo(GOL.x2, CAMPO.y + CAMPO.h + 32);
  ctx.lineTo(GOL.x2, CAMPO.y + CAMPO.h);
  ctx.stroke();
}

function desenharJogador(jogador, indice, ehAzul, ehGoleiroAdversario) {
  const x = ehGoleiroAdversario ? estado.goleiroX : jogador.x;
  const y = jogador.y;

  // Sombra
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anel do jogador ativo
  if (ehAzul && indice === estado.ativo) {
    const pulso = 2 + Math.sin(tempo * 6) * 1.5;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 21 + pulso * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Anel dourado dos companheiros que podem receber assistência
  if (
    ehAzul &&
    indice !== estado.ativo &&
    estado.tentAssist > 0 &&
    estaNaZonaDeAssistencia(jogador) &&
    estado.fase !== 'fim'
  ) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -tempo * 18;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Corpo
  let cor = ehAzul ? '#2563eb' : '#dc2626';
  if (jogador.gk) cor = ehAzul ? '#06b6d4' : '#f59e0b';
  ctx.fillStyle = cor;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(jogador.n), x, y + 0.5);
}

function desenharJogadores() {
  for (const adversario of vermelho) {
    desenharJogador(adversario, -1, false, adversario.gk);
  }
  for (let i = 0; i < azul.length; i += 1) {
    desenharJogador(azul[i], i, true, false);
  }
}

function desenharBola() {
  const { x, y } = estado.bola;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 7, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1220';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * 5.2, y + Math.sin(ang) * 5.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function desenharSeta(x1, y1, x2, y2, cor) {
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const ang = Math.atan2(y2 - y1, x2 - x1);
  const tam = 13;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(ang - 0.5) * tam, y2 - Math.sin(ang - 0.5) * tam);
  ctx.lineTo(x2 - Math.cos(ang + 0.5) * tam, y2 - Math.sin(ang + 0.5) * tam);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function desenharMira() {
  if (!estado.mira || estado.fase !== 'jogando') return;
  const avaliacao = avaliarMira(estado.mira);
  const { x, y } = estado.bola;

  if (!avaliacao.valido) {
    desenharSeta(x, y, estado.mira.x, estado.mira.y, 'rgba(248, 113, 113, 0.72)');
    return;
  }

  if (avaliacao.tipo === 'chute') {
    const cor = avaliacao.dentroDoGol ? '#fde047' : '#fb923c';
    desenharSeta(x, y, avaliacao.alvoX, avaliacao.alvoY, cor);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(avaliacao.alvoX, avaliacao.alvoY, 11, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  const cor = avaliacao.tipo === 'assistencia' ? '#fde047' : '#7dd3fc';
  desenharSeta(x, y, avaliacao.alvoX, avaliacao.alvoY, cor);
  ctx.strokeStyle = cor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(avaliacao.jogador.x, avaliacao.jogador.y, 25, 0, Math.PI * 2);
  ctx.stroke();
}

function desenharMensagem() {
  if (!estado.msg) return;
  ctx.save();
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const largura = Math.min(W - 40, ctx.measureText(estado.msg).width + 42);
  const x = (W - largura) / 2;
  const y = H - 128;
  retanguloArredondado(x, y, largura, 48, 14);
  ctx.fillStyle = 'rgba(3, 10, 22, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff7cc';
  ctx.fillText(estado.msg, W / 2, y + 25);
  ctx.restore();
}

function desenhar() {
  ctx.clearRect(0, 0, W, H);
  desenharCampo();
  desenharMira();
  desenharJogadores();
  desenharBola();
  desenharMensagem();
}

function atualizar(dt) {
  tempo += dt;

  if (estado.msgTimer > 0) {
    estado.msgTimer -= dt;
    if (estado.msgTimer <= 0) estado.msg = '';
  }

  if (!animacao) return;
  animacao.t += dt / animacao.duracao;
  const t = Math.min(1, animacao.t);
  const suave = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;

  estado.bola.x = animacao.deX + (animacao.paraX - animacao.deX) * suave;
  estado.bola.y = animacao.deY + (animacao.paraY - animacao.deY) * suave;
  estado.goleiroX =
    animacao.goleiroDe + (animacao.goleiroPara - animacao.goleiroDe) * suave;

  if (t >= 1) {
    const aoFim = animacao.aoFim;
    animacao = null;
    if (aoFim) aoFim();
  }
}

function loop(agora) {
  const dt = Math.min(0.05, (agora - ultimoQuadro) / 1000 || 0.016);
  ultimoQuadro = agora;
  atualizar(dt);
  desenhar();
  requestAnimationFrame(loop);
}

reiniciarJogo();
requestAnimationFrame(loop);
