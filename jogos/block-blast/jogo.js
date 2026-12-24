import {
  criarMotor,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 900;
const ALTURA = 800;

const LINHAS = 8;
const COLUNAS = 8;
const CELULA = 68;
const TABULEIRO = {
  x: (LARGURA - COLUNAS * CELULA) / 2,
  y: 62,
  w: COLUNAS * CELULA,
  h: LINHAS * CELULA,
};

const BANDEJA = { x: 40, y: 628, w: 820, h: 152, padding: 14, gap: 14 };
const SLOT_W = (BANDEJA.w - BANDEJA.padding * 2 - BANDEJA.gap * 2) / 3;
const SLOT_H = BANDEJA.h - BANDEJA.padding * 2;
const CELULA_MINI = 22;

const CHAVE_RECORDE = 'block_blast_recorde';

const CORES = [
  { base: '#ef4444', light: '#fca5a5', dark: '#991b1b' },
  { base: '#f97316', light: '#fdba74', dark: '#9a3412' },
  { base: '#facc15', light: '#fef08a', dark: '#854d0e' },
  { base: '#22c55e', light: '#86efac', dark: '#166534' },
  { base: '#38bdf8', light: '#7dd3fc', dark: '#075985' },
  { base: '#a855f7', light: '#d8b4fe', dark: '#6b21a8' },
  { base: '#ec4899', light: '#f9a8d4', dark: '#9d174d' },
];

const FORMAS_BRUTAS = [
  ['X'],
  ['XX'], ['X', 'X'],
  ['XXX'], ['X', 'X', 'X'],
  ['XXXX'], ['X', 'X', 'X', 'X'],
  ['XXXXX'], ['X', 'X', 'X', 'X', 'X'],
  ['XX', 'XX'],
  ['XXX', 'XXX'], ['XX', 'XX', 'XX'],
  ['X.', 'X.', 'XX'], ['XX', 'X.', 'X.'],
  ['XX', '.X', '.X'], ['.X', '.X', 'XX'],
  ['XXX', 'X..'], ['XXX', '..X'],
  ['X..', 'XXX'], ['..X', 'XXX'],
  ['XX.', '.XX'], ['.XX', 'XX.'],
  ['X.', 'XX', '.X'], ['.X', 'XX', 'X.'],
  ['XXX', '.X.'], ['.X.', 'XXX'],
  ['X.', 'XX', 'X.'], ['.X', 'XX', '.X'],
];

const FORMAS = FORMAS_BRUTAS.map((linhas) => {
  const celulas = [];
  linhas.forEach((linha, r) => {
    for (let c = 0; c < linha.length; c += 1) {
      if (linha[c] === 'X') celulas.push([r, c]);
    }
  });
  return {
    id: linhas.join('/'),
    celulas,
    altura: linhas.length,
    largura: Math.max(...linhas.map((linha) => linha.length)),
  };
});

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  pontos: document.querySelector('#pontos'),
  recorde: document.querySelector('#recorde'),
  linhas: document.querySelector('#linhas'),
};

function lerRecorde() {
  try {
    return Math.max(0, parseInt(localStorage.getItem(CHAVE_RECORDE), 10) || 0);
  } catch {
    return 0;
  }
}

function salvarRecorde() {
  try {
    localStorage.setItem(CHAVE_RECORDE, String(estado.recorde));
  } catch {
    // sem localStorage
  }
}

const estado = {
  fase: 'jogando', // jogando | fim
  tabuleiro: [],
  pecas: [null, null, null],
  arrastando: null,
  ponteiro: { x: 0, y: 0 },
  pontos: 0,
  linhas: 0,
  recorde: lerRecorde(),
  combo: 0,
  tempo: 0,
  tremor: 0,
  particulas: [],
  textos: [],
  banner: '',
  bannerT: 0,
};

let audioCtx = null;

function initAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function tocar(freq, dur, tipo = 'square', vol = 0.07, slide = 0) {
  if (!audioCtx) return;
  try {
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    }
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    // áudio indisponível
  }
}

function somEncaixe() {
  tocar(280, 0.07, 'triangle', 0.09, 80);
}

function somLinha(quantidade) {
  const base = 500 + quantidade * 80;
  tocar(base, 0.12, 'square', 0.09, 160);
  setTimeout(() => tocar(base + 180, 0.15, 'triangle', 0.08, 120), 80);
}

function somFim() {
  [360, 280, 200, 140].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'sawtooth', 0.07, -60), i * 120);
  });
}

function atualizarHUD() {
  if (estado.pontos > estado.recorde) {
    estado.recorde = estado.pontos;
    salvarRecorde();
  }
  if (els.pontos) els.pontos.textContent = String(estado.pontos);
  if (els.recorde) els.recorde.textContent = String(estado.recorde);
  if (els.linhas) els.linhas.textContent = String(estado.linhas);
}

function criarPeca() {
  const forma = escolher(FORMAS);
  const cor = Math.floor(realAleatorio(0, CORES.length));
  return { forma, cor };
}

function gerarPecas() {
  const pecas = [criarPeca(), criarPeca(), criarPeca()];
  if (pecas.every((peca) => peca.forma.id === pecas[0].forma.id)) {
    pecas[1] = criarPeca();
  }
  estado.pecas = pecas;
}

function novaPartida() {
  estado.fase = 'jogando';
  estado.tabuleiro = Array.from({ length: LINHAS }, () => Array(COLUNAS).fill(-1));
  estado.arrastando = null;
  estado.pontos = 0;
  estado.linhas = 0;
  estado.combo = 0;
  estado.tempo = 0;
  estado.tremor = 0;
  estado.particulas = [];
  estado.textos = [];
  estado.banner = '';
  estado.bannerT = 0;
  gerarPecas();
  atualizarHUD();
}

function podeColocar(forma, row, col, tabuleiro = estado.tabuleiro) {
  if (row < 0 || col < 0) return false;
  if (row + forma.altura > LINHAS || col + forma.largura > COLUNAS) return false;
  for (const [r, c] of forma.celulas) {
    if (tabuleiro[row + r][col + c] !== -1) return false;
  }
  return true;
}

function algumaJogada() {
  for (const peca of estado.pecas) {
    if (!peca) continue;
    const { forma } = peca;
    for (let row = 0; row <= LINHAS - forma.altura; row += 1) {
      for (let col = 0; col <= COLUNAS - forma.largura; col += 1) {
        if (podeColocar(forma, row, col)) return true;
      }
    }
  }
  return false;
}

function rectSlot(indice) {
  return {
    x: BANDEJA.x + BANDEJA.padding + indice * (SLOT_W + BANDEJA.gap),
    y: BANDEJA.y + BANDEJA.padding,
    w: SLOT_W,
    h: SLOT_H,
  };
}

function rectPecaBandeja(indice, peca) {
  const slot = rectSlot(indice);
  const w = peca.forma.largura * CELULA_MINI;
  const h = peca.forma.altura * CELULA_MINI;
  return {
    x: slot.x + (slot.w - w) / 2,
    y: slot.y + (slot.h - h) / 2,
    w,
    h,
  };
}

function calcularAlvoDrag(ponteiro, peca) {
  const { forma } = peca;
  const larguraPx = forma.largura * CELULA;
  const alturaPx = forma.altura * CELULA;
  const esquerda = ponteiro.x - larguraPx / 2;
  const topo = ponteiro.y - alturaPx / 2 - 14;
  const col = Math.round((esquerda - TABULEIRO.x) / CELULA);
  const row = Math.round((topo - TABULEIRO.y) / CELULA);
  const dentroArea = ponteiro.x >= TABULEIRO.x - 28
    && ponteiro.x <= TABULEIRO.x + TABULEIRO.w + 28
    && ponteiro.y >= TABULEIRO.y - 28
    && ponteiro.y <= TABULEIRO.y + TABULEIRO.h + 24;
  return {
    row,
    col,
    dentroArea,
    valido: dentroArea && podeColocar(forma, row, col),
  };
}

function criarParticulas(x, y, cor) {
  for (let i = 0; i < 7; i += 1) {
    const angulo = realAleatorio(0, Math.PI * 2);
    const velocidade = realAleatorio(60, 260);
    estado.particulas.push({
      x,
      y,
      vx: Math.cos(angulo) * velocidade,
      vy: Math.sin(angulo) * velocidade - 40,
      idade: 0,
      vida: realAleatorio(0.35, 0.75),
      tamanho: realAleatorio(4, 9),
      cor,
    });
  }
}

function colocarPeca(indice, peca, row, col) {
  for (const [r, c] of peca.forma.celulas) {
    estado.tabuleiro[row + r][col + c] = peca.cor;
  }
  estado.pecas[indice] = null;
  estado.arrastando = null;
  estado.pontos += peca.forma.celulas.length * 2;

  const linhasCheias = [];
  const colunasCheias = [];
  for (let r = 0; r < LINHAS; r += 1) {
    if (estado.tabuleiro[r].every((valor) => valor !== -1)) linhasCheias.push(r);
  }
  for (let c = 0; c < COLUNAS; c += 1) {
    let cheia = true;
    for (let r = 0; r < LINHAS; r += 1) {
      if (estado.tabuleiro[r][c] === -1) {
        cheia = false;
        break;
      }
    }
    if (cheia) colunasCheias.push(c);
  }

  const totalLinhas = linhasCheias.length + colunasCheias.length;
  if (totalLinhas > 0) {
    estado.combo += 1;
    const ganho = totalLinhas * 100 + (totalLinhas - 1) * 50 + (estado.combo - 1) * 25;
    estado.pontos += ganho;
    estado.linhas += totalLinhas;

    const celulas = new Set();
    for (const r of linhasCheias) {
      for (let c = 0; c < COLUNAS; c += 1) celulas.add(`${r},${c}`);
    }
    for (const c of colunasCheias) {
      for (let r = 0; r < LINHAS; r += 1) celulas.add(`${r},${c}`);
    }
    for (const chave of celulas) {
      const [r, c] = chave.split(',').map(Number);
      const corIdx = estado.tabuleiro[r][c];
      if (corIdx >= 0) {
        criarParticulas(
          TABULEIRO.x + c * CELULA + CELULA / 2,
          TABULEIRO.y + r * CELULA + CELULA / 2,
          CORES[corIdx].base,
        );
      }
      estado.tabuleiro[r][c] = -1;
    }

    estado.tremor = Math.min(11, 4 + totalLinhas * 2);
    estado.banner = totalLinhas > 1 ? `COMBO x${estado.combo}!` : 'LINHA!';
    estado.bannerT = 1.5;
    estado.textos.push({
      x: TABULEIRO.x + TABULEIRO.w / 2,
      y: TABULEIRO.y + TABULEIRO.h / 2,
      texto: `+${ganho}`,
      idade: 0,
      vida: 1.05,
      cor: '#fde047',
    });
    somLinha(totalLinhas);
  } else {
    estado.combo = 0;
    somEncaixe();
  }

  if (estado.pecas.every((p) => !p)) gerarPecas();

  if (!algumaJogada()) {
    finalizarJogo();
  } else {
    atualizarHUD();
  }
}

function finalizarJogo() {
  estado.fase = 'fim';
  estado.arrastando = null;
  atualizarHUD();
  somFim();
}


function coordenadasCanvas(evento) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evento.clientX - rect.left) / rect.width) * LARGURA,
    y: ((evento.clientY - rect.top) / rect.height) * ALTURA,
  };
}

canvas.addEventListener('pointerdown', (evento) => {
  evento.preventDefault();
  initAudio();
  const p = coordenadasCanvas(evento);

  if (estado.fase === 'fim') {
    novaPartida();
    return;
  }
  if (estado.fase !== 'jogando') return;

  for (let i = 0; i < estado.pecas.length; i += 1) {
    const peca = estado.pecas[i];
    if (!peca) continue;
    const slot = rectSlot(i);
    if (
      p.x >= slot.x && p.x <= slot.x + slot.w
      && p.y >= slot.y && p.y <= slot.y + slot.h
    ) {
      estado.arrastando = { indice: i, peca };
      estado.ponteiro.x = p.x;
      estado.ponteiro.y = p.y;
      canvas.setPointerCapture?.(evento.pointerId);
      return;
    }
  }
}, { passive: false });

canvas.addEventListener('pointermove', (evento) => {
  if (!estado.arrastando) return;
  evento.preventDefault();
  const p = coordenadasCanvas(evento);
  estado.ponteiro.x = p.x;
  estado.ponteiro.y = p.y;
}, { passive: false });

function soltarPonteiro(evento) {
  if (!estado.arrastando) return;
  if (evento) {
    const p = coordenadasCanvas(evento);
    estado.ponteiro.x = p.x;
    estado.ponteiro.y = p.y;
  }
  const arr = estado.arrastando;
  const alvo = calcularAlvoDrag(estado.ponteiro, arr.peca);
  if (alvo.valido) {
    colocarPeca(arr.indice, arr.peca, alvo.row, alvo.col);
  } else {
    estado.arrastando = null;
    if (alvo.dentroArea) {
      estado.banner = 'NÃO CABE AQUI!';
      estado.bannerT = 0.8;
    }
  }
}

window.addEventListener('pointerup', (evento) => {
  soltarPonteiro(evento);
});

window.addEventListener('pointercancel', () => {
  estado.arrastando = null;
});

window.addEventListener('blur', () => {
  estado.arrastando = null;
});

function atualizar(dt) {
  estado.tempo += dt;
  estado.tremor = Math.max(0, estado.tremor - dt * 24);
  estado.bannerT = Math.max(0, estado.bannerT - dt);

  for (let i = estado.particulas.length - 1; i >= 0; i -= 1) {
    const p = estado.particulas[i];
    p.idade += dt;
    if (p.idade >= p.vida) {
      estado.particulas.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }

  for (let i = estado.textos.length - 1; i >= 0; i -= 1) {
    const t = estado.textos[i];
    t.idade += dt;
    t.y -= 34 * dt;
    if (t.idade >= t.vida) estado.textos.splice(i, 1);
  }
}

function retanguloArredondado(ctx, x, y, w, h, r) {
  const raio = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.lineTo(x + w - raio, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + raio);
  ctx.lineTo(x + w, y + h - raio);
  ctx.quadraticCurveTo(x + w, y + h, x + w - raio, y + h);
  ctx.lineTo(x + raio, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - raio);
  ctx.lineTo(x, y + raio);
  ctx.quadraticCurveTo(x, y, x + raio, y);
  ctx.closePath();
}

function desenharBloco(ctx, x, y, tamanho, corIdx, alpha = 1) {
  const cor = CORES[corIdx] || CORES[0];
  const pad = Math.max(1.5, tamanho * 0.06);
  const raio = Math.max(3.5, tamanho * 0.18);

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = 'rgba(2,6,23,0.35)';
  retanguloArredondado(ctx, x + pad * 0.5, y + pad * 1.1, tamanho - pad, tamanho - pad, raio);
  ctx.fill();

  const gradiente = ctx.createLinearGradient(x, y, x + tamanho, y + tamanho);
  gradiente.addColorStop(0, cor.light);
  gradiente.addColorStop(0.48, cor.base);
  gradiente.addColorStop(1, cor.dark);
  ctx.fillStyle = gradiente;
  retanguloArredondado(ctx, x + pad, y + pad, tamanho - pad * 2, tamanho - pad * 2, raio);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = Math.max(1, tamanho * 0.03);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  retanguloArredondado(
    ctx,
    x + pad * 1.7,
    y + pad * 1.7,
    (tamanho - pad * 3) * 0.48,
    (tamanho - pad * 3) * 0.2,
    raio * 0.5,
  );
  ctx.fill();

  ctx.restore();
}

function desenharFundo(ctx) {
  const fundo = ctx.createLinearGradient(0, 0, 0, ALTURA);
  fundo.addColorStop(0, '#071126');
  fundo.addColorStop(0.55, '#0d1b3a');
  fundo.addColorStop(1, '#0a1730');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  const brilho = ctx.createRadialGradient(LARGURA / 2, 260, 40, LARGURA / 2, 260, 520);
  brilho.addColorStop(0, 'rgba(56,189,248,0.12)');
  brilho.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, LARGURA, ALTURA);
}

function desenharTabuleiro(ctx) {
  retanguloArredondado(
    ctx,
    TABULEIRO.x - 12,
    TABULEIRO.y - 12,
    TABULEIRO.w + 24,
    TABULEIRO.h + 24,
    20,
  );
  ctx.fillStyle = 'rgba(9,18,40,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let r = 0; r < LINHAS; r += 1) {
    for (let c = 0; c < COLUNAS; c += 1) {
      const x = TABULEIRO.x + c * CELULA;
      const y = TABULEIRO.y + r * CELULA;
      const valor = estado.tabuleiro[r][c];
      if (valor >= 0) {
        desenharBloco(ctx, x, y, CELULA, valor);
      } else {
        retanguloArredondado(ctx, x + 4, y + 4, CELULA - 8, CELULA - 8, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }
}

function desenharPrevia(ctx, peca, row, col, valido) {
  for (const [r, c] of peca.forma.celulas) {
    const tr = row + r;
    const tc = col + c;
    if (tr < 0 || tr >= LINHAS || tc < 0 || tc >= COLUNAS) continue;
    const x = TABULEIRO.x + tc * CELULA;
    const y = TABULEIRO.y + tr * CELULA;
    desenharBloco(ctx, x, y, CELULA, peca.cor, valido ? 0.42 : 0.22);
    if (!valido) {
      retanguloArredondado(ctx, x + 4, y + 4, CELULA - 8, CELULA - 8, 10);
      ctx.fillStyle = 'rgba(239,68,68,0.28)';
      ctx.fill();
    }
  }
}

function desenharBandeja(ctx) {
  retanguloArredondado(ctx, BANDEJA.x, BANDEJA.y, BANDEJA.w, BANDEJA.h, 18);
  ctx.fillStyle = 'rgba(9,18,40,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,189,248,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (let i = 0; i < estado.pecas.length; i += 1) {
    const slot = rectSlot(i);
    retanguloArredondado(ctx, slot.x, slot.y, slot.w, slot.h, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const peca = estado.pecas[i];
    if (!peca) continue;
    if (estado.arrastando && estado.arrastando.indice === i) continue;
    const pos = rectPecaBandeja(i, peca);
    for (const [r, c] of peca.forma.celulas) {
      desenharBloco(
        ctx,
        pos.x + c * CELULA_MINI,
        pos.y + r * CELULA_MINI,
        CELULA_MINI,
        peca.cor,
      );
    }
  }
}

function desenharArrastando(ctx) {
  if (!estado.arrastando) return;
  const peca = estado.arrastando.peca;
  const alvo = calcularAlvoDrag(estado.ponteiro, peca);

  if (alvo.dentroArea) {
    desenharPrevia(ctx, peca, alvo.row, alvo.col, alvo.valido);
    return;
  }

  const escala = CELULA * 0.7;
  const w = peca.forma.largura * escala;
  const h = peca.forma.altura * escala;
  const left = estado.ponteiro.x - w / 2;
  const top = estado.ponteiro.y - h / 2 - 8;
  for (const [r, c] of peca.forma.celulas) {
    desenharBloco(ctx, left + c * escala, top + r * escala, escala, peca.cor, 0.92);
  }
}

function desenharEfeitos(ctx) {
  for (const p of estado.particulas) {
    const alpha = limitar(1 - p.idade / p.vida, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.cor;
    ctx.fillRect(p.x - p.tamanho / 2, p.y - p.tamanho / 2, p.tamanho, p.tamanho);
    ctx.restore();
  }

  for (const t of estado.textos) {
    const alpha = limitar(1 - t.idade / t.vida, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.strokeText(t.texto, t.x, t.y);
    ctx.fillStyle = t.cor;
    ctx.fillText(t.texto, t.x, t.y);
    ctx.restore();
  }
}

function desenharBanner(ctx) {
  if (!estado.banner || estado.bannerT <= 0) return;
  const alpha = limitar(estado.bannerT / 0.25, 0, 1);
  const escala = 1 + Math.max(0, estado.bannerT - 1.2) * 0.8;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(LARGURA / 2, TABULEIRO.y + 88);
  ctx.scale(escala, escala);
  ctx.textAlign = 'center';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(2,6,23,0.85)';
  ctx.strokeText(estado.banner, 0, 0);
  ctx.fillStyle = '#fde047';
  ctx.fillText(estado.banner, 0, 0);
  ctx.restore();
}

function desenharFim(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,7,18,0.78)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('FIM DE JOGO', LARGURA / 2, 290);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Pontos: ${estado.pontos}`, LARGURA / 2, 345);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`Recorde: ${estado.recorde}`, LARGURA / 2, 385);

  ctx.fillStyle = '#86efac';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Linhas completadas: ${estado.linhas}`, LARGURA / 2, 423);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Toque na tela para jogar de novo', LARGURA / 2, 482);
  ctx.restore();
}

function desenhar(ctx) {
  desenharFundo(ctx);

  const tremorX = estado.tremor > 0 ? realAleatorio(-estado.tremor, estado.tremor) : 0;
  const tremorY = estado.tremor > 0 ? realAleatorio(-estado.tremor, estado.tremor) : 0;
  ctx.save();
  ctx.translate(tremorX, tremorY);
  desenharTabuleiro(ctx);
  desenharBandeja(ctx);
  desenharArrastando(ctx);
  desenharEfeitos(ctx);
  desenharBanner(ctx);
  ctx.restore();

  if (estado.fase === 'fim') desenharFim(ctx);
}

const btnTelaCheia = document.querySelector('#btn-tela-cheia');
function atualizarBotaoTelaCheia() {
  if (!btnTelaCheia) return;
  const ativo = !!(document.fullscreenElement || document.webkitFullscreenElement);
  btnTelaCheia.textContent = ativo ? '✕ Sair da tela cheia' : '⛶ Tela cheia';
}

async function alternarTelaCheia() {
  initAudio();
  try {
    const ativo = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!ativo) {
      const alvo = document.querySelector('.pagina') || document.documentElement;
      if (alvo.requestFullscreen) await alvo.requestFullscreen();
      else if (alvo.webkitRequestFullscreen) alvo.webkitRequestFullscreen();
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    // bloqueado pelo navegador
  }
  atualizarBotaoTelaCheia();
}

if (btnTelaCheia) {
  btnTelaCheia.addEventListener('click', alternarTelaCheia);
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
    btnTelaCheia.hidden = true;
  }
}
document.addEventListener('fullscreenchange', atualizarBotaoTelaCheia);
document.addEventListener('webkitfullscreenchange', atualizarBotaoTelaCheia);

novaPartida();

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

motor.iniciar();
