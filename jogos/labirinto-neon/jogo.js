import {
  criarMotor,
  criarEntrada,
  escolher,
} from '../../biblioteca/index.js';

const TILE = 32;
const COLS = 19;
const ROWS = 15;
const WIDTH = COLS * TILE;
const HEIGHT = ROWS * TILE;

const MAPA_BASE = [
  '###################',
  '#........#........#',
  '#o##.###.#.###.##o#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '   #.#.......#.#   ',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#.....#.....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '###################',
];

const DIRS = [
  { x: 0, y: -1 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 0 },
];

const CORES_FANTASMAS = ['#ff4d6d', '#ff9ecb', '#4dd8ff', '#ffb454'];
const CASAS_FANTASMAS = [
  { c: 7, r: 7 },
  { c: 8, r: 7 },
  { c: 10, r: 7 },
  { c: 11, r: 7 },
];

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  pontos: document.querySelector('#pontos'),
  vidas: document.querySelector('#vidas'),
  nivel: document.querySelector('#nivel'),
  poder: document.querySelector('#poder'),
};

const entrada = criarEntrada(canvas, { largura: WIDTH, altura: HEIGHT });
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

let audioCtx = null;
let somWakaAlterna = false;

function initAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function tocar(freq, dur, tipo = 'square', vol = 0.05, slide = 0) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function somWaka() {
  somWakaAlterna = !somWakaAlterna;
  tocar(somWakaAlterna ? 420 : 330, 0.055, 'square', 0.045, somWakaAlterna ? 80 : -70);
}
function somPower() {
  [320, 480, 640].forEach((f, i) => setTimeout(() => tocar(f, 0.12, 'triangle', 0.07), i * 60));
}
function somComeFantasma() {
  [700, 900, 1200].forEach((f, i) => setTimeout(() => tocar(f, 0.1, 'square', 0.075), i * 50));
}
function somMorte() {
  [520, 420, 320, 220, 140].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.16, 'sawtooth', 0.08, -60), i * 100);
  });
}
function somNivel() {
  [440, 550, 660, 880].forEach((f, i) => setTimeout(() => tocar(f, 0.14, 'triangle', 0.075), i * 100));
}

const estado = {
  rodando: false,
  acabou: false,
  pontos: 0,
  vidas: 3,
  nivel: 1,
  grade: [],
  restantes: 0,
  powerTimer: 0,
  comboFantasma: 0,
  invuln: 0,
  tempoJogo: 0,
  bannerNivel: 0,
  jogador: null,
  fantasmas: [],
  textos: [],
  fundoLabirinto: null,
};

function atualizarHUD() {
  if (els.pontos) els.pontos.textContent = String(estado.pontos);
  if (els.vidas) els.vidas.textContent = String(Math.max(0, estado.vidas));
  if (els.nivel) els.nivel.textContent = String(estado.nivel);
  if (els.poder) els.poder.textContent = `${Math.ceil(estado.powerTimer)}s`;
}

function construirGrade() {
  estado.grade = MAPA_BASE.map((linha) => linha.split(''));
  let total = 0;
  for (const linha of estado.grade) {
    for (const ch of linha) {
      if (ch === '.' || ch === 'o') total += 1;
    }
  }
  estado.restantes = total;
}

function criarJogador() {
  return {
    ehJogador: true,
    x: 8 * TILE + TILE / 2,
    y: 13 * TILE + TILE / 2,
    dir: { x: -1, y: 0 },
    proxDir: { x: -1, y: 0 },
    angulo: Math.PI,
    vel: 128,
  };
}

function criarFantasmas() {
  return CASAS_FANTASMAS.map((casa, i) => ({
    ehJogador: false,
    indice: i,
    casa,
    x: casa.c * TILE + TILE / 2,
    y: casa.r * TILE + TILE / 2,
    dir: { ...DIRS[i % DIRS.length] },
    angulo: 0,
    vel: 95,
    cor: CORES_FANTASMAS[i],
    vulneravel: false,
    comido: false,
  }));
}

function posicionarPersonagens() {
  estado.jogador = criarJogador();
  estado.fantasmas = criarFantasmas();
  estado.powerTimer = 0;
  estado.comboFantasma = 0;
}

function prepararFundoLabirinto() {
  const off = document.createElement('canvas');
  off.width = WIDTH;
  off.height = HEIGHT;
  const g = off.getContext('2d');

  const fundo = g.createLinearGradient(0, 0, WIDTH, HEIGHT);
  fundo.addColorStop(0, '#050816');
  fundo.addColorStop(1, '#080b22');
  g.fillStyle = fundo;
  g.fillRect(0, 0, WIDTH, HEIGHT);

  // Estrelinhas discretas
  g.fillStyle = 'rgba(148,163,184,0.18)';
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 97) % WIDTH;
    const y = (i * 53 + i * i * 7) % HEIGHT;
    g.fillRect(x, y, 2, 2);
  }

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (MAPA_BASE[r][c] !== '#') continue;
      const x = c * TILE;
      const y = r * TILE;
      g.save();
      g.shadowColor = '#2563eb';
      g.shadowBlur = 8;
      g.fillStyle = '#0d1b4b';
      g.strokeStyle = '#3b82f6';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + 6, y + 2);
      g.lineTo(x + TILE - 6, y + 2);
      g.quadraticCurveTo(x + TILE - 2, y + 2, x + TILE - 2, y + 6);
      g.lineTo(x + TILE - 2, y + TILE - 6);
      g.quadraticCurveTo(x + TILE - 2, y + TILE - 2, x + TILE - 6, y + TILE - 2);
      g.lineTo(x + 6, y + TILE - 2);
      g.quadraticCurveTo(x + 2, y + TILE - 2, x + 2, y + TILE - 6);
      g.lineTo(x + 2, y + 6);
      g.quadraticCurveTo(x + 2, y + 2, x + 6, y + 2);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  estado.fundoLabirinto = off;
}

function iniciarJogo() {
  initAudio();
  estado.rodando = true;
  estado.acabou = false;
  estado.pontos = 0;
  estado.vidas = 3;
  estado.nivel = 1;
  estado.tempoJogo = 0;
  estado.invuln = 1.2;
  estado.bannerNivel = 1.8;
  estado.textos = [];
  construirGrade();
  prepararFundoLabirinto();
  posicionarPersonagens();
  atualizarHUD();
}

function proximoNivel() {
  estado.nivel += 1;
  estado.tempoJogo = 0;
  estado.bannerNivel = 2;
  estado.invuln = 1.3;
  estado.textos = [];
  construirGrade();
  posicionarPersonagens();
  somNivel();
  atualizarHUD();
}

function perderVida() {
  estado.vidas -= 1;
  somMorte();
  estado.textos = [];
  if (estado.vidas <= 0) {
    estado.rodando = false;
    estado.acabou = true;
    atualizarHUD();
    return;
  }
  posicionarPersonagens();
  estado.invuln = 2;
  atualizarHUD();
}

function tileEm(c, r) {
  if (r < 0 || r >= ROWS) return '#';
  if (r === 7) c = ((c % COLS) + COLS) % COLS;
  if (c < 0 || c >= COLS) return '#';
  return estado.grade[r][c];
}

function podeMover(c, r) {
  return tileEm(c, r) !== '#';
}

function definirDirecao(dx, dy) {
  if (!estado.rodando || !estado.jogador) return;
  const j = estado.jogador;
  if (j.dir && j.dir.x === -dx && j.dir.y === -dy) {
    j.dir = { x: dx, y: dy };
    j.proxDir = { x: dx, y: dy };
  } else {
    j.proxDir = { x: dx, y: dy };
  }
}

function alvoFantasma(g) {
  const j = estado.jogador;
  const pc = Math.floor(j.x / TILE);
  const pr = Math.floor(j.y / TILE);
  const cacando = Math.floor(estado.tempoJogo / 7) % 2 === 1;

  if (!cacando) {
    const cantos = [
      { c: COLS - 2, r: 1 },
      { c: 1, r: 1 },
      { c: COLS - 2, r: ROWS - 2 },
      { c: 1, r: ROWS - 2 },
    ];
    return cantos[g.indice] || cantos[0];
  }

  if (g.indice === 0) return { c: pc, r: pr };
  if (g.indice === 1) {
    return {
      c: pc + (j.dir.x || 0) * 3,
      r: pr + (j.dir.y || 0) * 3,
    };
  }
  if (g.indice === 2) {
    return { c: pc + 3, r: pr + 3 };
  }
  return { c: pc - 3, r: pr - 3 };
}

function escolherDirecaoFantasma(g, c, r) {
  const opcoes = [];
  for (const d of DIRS) {
    const reverso = g.dir && d.x === -g.dir.x && d.y === -g.dir.y;
    if (reverso) continue;
    if (podeMover(c + d.x, r + d.y)) opcoes.push(d);
  }

  if (opcoes.length === 0) {
    if (g.dir && podeMover(c - g.dir.x, r - g.dir.y)) {
      g.dir = { x: -g.dir.x, y: -g.dir.y };
    } else {
      g.dir = { x: 0, y: 0 };
    }
    return;
  }

  if (g.vulneravel) {
    g.dir = { ...escolher(opcoes) };
    return;
  }

  const alvo = g.comido ? g.casa : alvoFantasma(g);
  let melhor = Infinity;
  let escolhida = opcoes[0];

  for (const d of opcoes) {
    const nc = c + d.x;
    const nr = r + d.y;
    let dx = Math.abs((((nc % COLS) + COLS) % COLS) - alvo.c);
    dx = Math.min(dx, COLS - dx);
    const dy = nr - alvo.r;
    const dist = dx * dx + dy * dy;
    if (dist < melhor) {
      melhor = dist;
      escolhida = d;
    }
  }
  g.dir = { ...escolhida };
}

function moverEntidade(e, dt) {
  let restante = e.vel * dt;
  let passos = 0;

  while (restante > 0.001 && passos < 30) {
    passos += 1;
    const passo = Math.min(restante, 2);
    const c = Math.floor(e.x / TILE);
    const r = Math.floor(e.y / TILE);
    const cx = c * TILE + TILE / 2;
    const cy = r * TILE + TILE / 2;
    const noCentro = Math.abs(e.x - cx) <= passo && Math.abs(e.y - cy) <= passo;

    if (noCentro) {
      e.x = cx;
      e.y = cy;

      if (e.ehJogador) {
        if (
          e.proxDir &&
          (e.proxDir.x !== 0 || e.proxDir.y !== 0) &&
          podeMover(c + e.proxDir.x, r + e.proxDir.y)
        ) {
          e.dir = { ...e.proxDir };
        }
        if (
          !e.dir ||
          (e.dir.x === 0 && e.dir.y === 0) ||
          !podeMover(c + e.dir.x, r + e.dir.y)
        ) {
          e.dir = { x: 0, y: 0 };
          break;
        }
      } else {
        if (e.comido && e.casa.c === c && e.casa.r === r) {
          e.comido = false;
          e.vulneravel = false;
        }
        escolherDirecaoFantasma(e, c, r);
        if (
          !e.dir ||
          (e.dir.x === 0 && e.dir.y === 0) ||
          !podeMover(c + e.dir.x, r + e.dir.y)
        ) {
          break;
        }
      }
    }

    e.x += e.dir.x * passo;
    e.y += e.dir.y * passo;
    restante -= passo;

    if (e.x < 0) e.x += WIDTH;
    else if (e.x >= WIDTH) e.x -= WIDTH;
  }

  if (e.dir && (e.dir.x !== 0 || e.dir.y !== 0)) {
    e.angulo = Math.atan2(e.dir.y, e.dir.x);
  }
}

function consumirTile() {
  const j = estado.jogador;
  const c = Math.floor(j.x / TILE);
  const r = Math.floor(j.y / TILE);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  const ch = estado.grade[r][c];

  if (ch === '.') {
    estado.grade[r][c] = ' ';
    estado.pontos += 10;
    estado.restantes -= 1;
    somWaka();
  } else if (ch === 'o') {
    estado.grade[r][c] = ' ';
    estado.pontos += 50;
    estado.restantes -= 1;
    estado.powerTimer = 7;
    estado.comboFantasma = 0;
    for (const g of estado.fantasmas) {
      if (!g.comido) g.vulneravel = true;
    }
    somPower();
  }
}

function verificarColisoes() {
  if (estado.invuln > 0) return;
  const j = estado.jogador;
  for (const g of estado.fantasmas) {
    if (g.comido) continue;
    if (Math.hypot(g.x - j.x, g.y - j.y) > 20) continue;

    if (g.vulneravel) {
      g.comido = true;
      g.vulneravel = false;
      estado.comboFantasma += 1;
      const ganho = 200 * Math.pow(2, Math.min(3, estado.comboFantasma - 1));
      estado.pontos += ganho;
      estado.textos.push({
        x: g.x,
        y: g.y - 12,
        texto: `+${ganho}`,
        cor: '#38bdf8',
        idade: 0,
        vida: 0.9,
      });
      somComeFantasma();
    } else {
      perderVida();
      break;
    }
  }
}

function atualizar(dt) {
  for (let i = estado.textos.length - 1; i >= 0; i -= 1) {
    const t = estado.textos[i];
    t.idade += dt;
    if (t.idade >= t.vida) estado.textos.splice(i, 1);
  }
  estado.bannerNivel = Math.max(0, estado.bannerNivel - dt);

  if (!estado.rodando) return;

  estado.tempoJogo += dt;
  estado.invuln = Math.max(0, estado.invuln - dt);

  if (entrada.pressionada('ArrowLeft') || entrada.pressionada('KeyA')) definirDirecao(-1, 0);
  if (entrada.pressionada('ArrowRight') || entrada.pressionada('KeyD')) definirDirecao(1, 0);
  if (entrada.pressionada('ArrowUp') || entrada.pressionada('KeyW')) definirDirecao(0, -1);
  if (entrada.pressionada('ArrowDown') || entrada.pressionada('KeyS')) definirDirecao(0, 1);

  if (estado.powerTimer > 0) {
    estado.powerTimer = Math.max(0, estado.powerTimer - dt);
    if (estado.powerTimer === 0) {
      for (const g of estado.fantasmas) g.vulneravel = false;
    }
  }

  const j = estado.jogador;
  j.vel = Math.min(170, 128 + (estado.nivel - 1) * 4);
  for (const g of estado.fantasmas) {
    if (g.comido) g.vel = 230;
    else if (g.vulneravel) g.vel = 72;
    else g.vel = Math.min(145, 94 + (estado.nivel - 1) * 5);
  }

  moverEntidade(j, dt);
  consumirTile();
  if (estado.restantes <= 0) {
    proximoNivel();
    return;
  }

  for (const g of estado.fantasmas) moverEntidade(g, dt);
  verificarColisoes();
  atualizarHUD();
}

function desenharPontos(ctx, tempo) {
  const pulso = 1 + Math.sin(tempo * 6) * 0.18;
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const ch = estado.grade[r][c];
      if (ch === '.') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(c * TILE + TILE / 2, r * TILE + TILE / 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch === 'o') {
        const x = c * TILE + TILE / 2;
        const y = r * TILE + TILE / 2;
        ctx.save();
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#fff7cc';
        ctx.beginPath();
        ctx.arc(x, y, 5.6 * pulso, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

function desenharJogador(ctx, tempo) {
  const j = estado.jogador;
  if (!j) return;
  if (estado.invuln > 0 && Math.floor(tempo * 12) % 2 === 0) return;

  const abertura = 0.14 + Math.abs(Math.sin(tempo * 11)) * 0.22;
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.angulo || 0);
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 13, abertura * Math.PI, Math.PI * 2 - abertura * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-1, -7, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharFantasma(ctx, g, tempo) {
  ctx.save();
  ctx.translate(g.x, g.y);

  if (g.comido) {
    const ox = (g.dir.x || 0) * 2;
    const oy = (g.dir.y || 0) * 2;
    ctx.fillStyle = '#ffffff';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(lado * 5, -2, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2563eb';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lado * 5 + ox, -2 + oy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const piscar = g.vulneravel && estado.powerTimer < 2 && Math.floor(estado.powerTimer * 10) % 2 === 0;
  const cor = g.vulneravel ? (piscar ? '#f8fafc' : '#2563eb') : g.cor;
  const r = 13;

  ctx.shadowColor = cor;
  ctx.shadowBlur = g.vulneravel ? 12 : 8;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(0, -2, r, Math.PI, 0);
  ctx.lineTo(r, 8);
  ctx.quadraticCurveTo(r * 0.66, 15, r * 0.33, 9);
  ctx.quadraticCurveTo(0, 15, -r * 0.33, 9);
  ctx.quadraticCurveTo(-r * 0.66, 15, -r, 8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  if (g.vulneravel) {
    ctx.fillStyle = '#ffffff';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lado * 4.5, -3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 5);
    ctx.lineTo(-3, 3);
    ctx.lineTo(0, 5);
    ctx.lineTo(3, 3);
    ctx.lineTo(6, 5);
    ctx.stroke();
  } else {
    const ox = (g.dir.x || 0) * 1.8;
    const oy = (g.dir.y || 0) * 1.8;
    ctx.fillStyle = '#ffffff';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(lado * 4.8, -3, 3.6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#172554';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lado * 4.8 + ox, -3 + oy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function desenharTextos(ctx) {
  for (const t of estado.textos) {
    const progresso = t.idade / t.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.strokeText(t.texto, t.x, t.y - progresso * 22);
    ctx.fillStyle = t.cor;
    ctx.fillText(t.texto, t.x, t.y - progresso * 22);
    ctx.restore();
  }
}

function desenharOverlay(ctx, titulo, linhas) {
  ctx.fillStyle = 'rgba(3, 7, 20, 0.86)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(titulo, WIDTH / 2, HEIGHT / 2 - 54);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 16px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, WIDTH / 2, HEIGHT / 2 - 4 + i * 29);
  });
}

function desenhar(ctx, _delta, tempo) {
  if (estado.fundoLabirinto) {
    ctx.drawImage(estado.fundoLabirinto, 0, 0);
  } else {
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  if (estado.rodando || estado.acabou) {
    desenharPontos(ctx, tempo);
    desenharJogador(ctx, tempo);
    for (const g of estado.fantasmas) desenharFantasma(ctx, g, tempo);
    desenharTextos(ctx);
  }

  const vinheta = ctx.createRadialGradient(
    WIDTH / 2,
    HEIGHT / 2,
    HEIGHT * 0.35,
    WIDTH / 2,
    HEIGHT / 2,
    HEIGHT * 0.85,
  );
  vinheta.addColorStop(0, 'rgba(0,0,0,0)');
  vinheta.addColorStop(1, 'rgba(2,6,23,0.35)');
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (estado.rodando && estado.bannerNivel > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, estado.bannerNivel);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.fillStyle = '#facc15';
    const texto = `NÍVEL ${estado.nivel}`;
    ctx.strokeText(texto, WIDTH / 2, HEIGHT / 2 - 12);
    ctx.fillText(texto, WIDTH / 2, HEIGHT / 2 - 12);
    ctx.restore();
  }

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'LABIRINTO NEON', [
      'Coma todos os pontos e fuja dos fantasmas!',
      'Pegue as frutas de poder para virar o jogo',
      'Setas/WASD ou botões para mover',
      'Clique/toque ou Espaço para começar',
    ]);
  } else if (estado.acabou) {
    desenharOverlay(ctx, 'FIM DE JOGO', [
      `Pontos: ${estado.pontos}`,
      `Nível alcançado: ${estado.nivel}`,
      'Clique/toque para jogar de novo',
    ]);
  }
}

function bindBotao(id, aoTocar) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    initAudio();
    aoTocar();
  };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('mousedown', start);
}

bindBotao('btn-move-left', () => definirDirecao(-1, 0));
bindBotao('btn-move-right', () => definirDirecao(1, 0));
bindBotao('btn-move-up', () => definirDirecao(0, -1));
bindBotao('btn-move-down', () => definirDirecao(0, 1));

entrada.aoPressionar('ArrowLeft', () => definirDirecao(-1, 0));
entrada.aoPressionar('ArrowRight', () => definirDirecao(1, 0));
entrada.aoPressionar('ArrowUp', () => definirDirecao(0, -1));
entrada.aoPressionar('ArrowDown', () => definirDirecao(0, 1));
entrada.aoPressionar('KeyA', () => definirDirecao(-1, 0));
entrada.aoPressionar('KeyD', () => definirDirecao(1, 0));
entrada.aoPressionar('KeyW', () => definirDirecao(0, -1));
entrada.aoPressionar('KeyS', () => definirDirecao(0, 1));

canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (!estado.rodando) iniciarJogo();
});

window.addEventListener('keydown', (evento) => {
  const tecla = evento.key;
  if (['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S'].includes(tecla)) {
    initAudio();
    if (!estado.rodando) iniciarJogo();
  }
});

const btnTelaCheia = document.querySelector('#btn-tela-cheia');
function atualizarBotaoTelaCheia() {
  if (!btnTelaCheia) return;
  const ativo = !!(document.fullscreenElement || document.webkitFullscreenElement);
  btnTelaCheia.textContent = ativo ? '✕ Sair da tela cheia' : '⛶ Tela cheia';
  if (ativo && !estado.rodando) iniciarJogo();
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
  const ativo = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (ativo && !estado.rodando) iniciarJogo();
}

if (btnTelaCheia) {
  btnTelaCheia.addEventListener('click', alternarTelaCheia);
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
    btnTelaCheia.hidden = true;
  }
}
document.addEventListener('fullscreenchange', atualizarBotaoTelaCheia);
document.addEventListener('webkitfullscreenchange', atualizarBotaoTelaCheia);

prepararFundoLabirinto();
atualizarHUD();

const motor = criarMotor({
  canvas,
  largura: WIDTH,
  altura: HEIGHT,
  atualizar,
  desenhar,
});

motor.iniciar();
