import {
  criarMotor,
  criarEntrada,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 960;
const ALTURA = 600;
const DURACAO = 60;

const CORES_TINTA = ['#38bdf8', '#facc15', '#a3e635', '#f472b6', '#c084fc', '#fb923c'];
const CORES_CAMISA = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'];
const CORES_CALCA = ['#1e3a8a', '#334155', '#4b5563', '#3f6212', '#581c87', '#7c2d12'];
const CORES_PELE = ['#f2c6a0', '#d99a6c', '#b8734b', '#8d5524', '#6b3e26'];
const CORES_CABELO = ['#1f2937', '#3b2416', '#a16207', '#d97706', '#7c2d12', '#f8fafc'];

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  pontos: document.querySelector('#pontos'),
  tempo: document.querySelector('#tempo'),
  combo: document.querySelector('#combo'),
  precisao: document.querySelector('#precisao'),
};

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });

const comandos = { esquerda: false, direita: false, frente: false, tras: false };
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

function bindBotao(id, onStart, onEnd) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => { e.preventDefault(); initAudio(); onStart(); };
  const end = (e) => { e.preventDefault(); onEnd(); };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('touchend', end, { passive: false });
  el.addEventListener('touchcancel', end, { passive: false });
  el.addEventListener('mousedown', start);
  el.addEventListener('mouseup', end);
  el.addEventListener('mouseleave', end);
}

bindBotao('btn-move-left', () => { comandos.esquerda = true; }, () => { comandos.esquerda = false; });
bindBotao('btn-move-right', () => { comandos.direita = true; }, () => { comandos.direita = false; });
bindBotao('btn-move-up', () => { comandos.frente = true; }, () => { comandos.frente = false; });
bindBotao('btn-move-down', () => { comandos.tras = true; }, () => { comandos.tras = false; });

let audioCtx = null;

function initAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function tocar(freq, dur, tipo = 'square', vol = 0.06, slide = 0) {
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

function somTiro() {
  tocar(520, 0.06, 'square', 0.05, -230);
}

function somAcerto() {
  tocar(720, 0.09, 'triangle', 0.09, 260);
  setTimeout(() => tocar(1020, 0.08, 'triangle', 0.07, 120), 45);
}

function somErro() {
  tocar(200, 0.05, 'square', 0.035, -60);
}

function somTiroInimigo() {
  tocar(360, 0.1, 'sawtooth', 0.05, -140);
}

function somImpactoInimigo() {
  tocar(180, 0.2, 'square', 0.08, -80);
  setTimeout(() => tocar(120, 0.25, 'sawtooth', 0.07, -40), 70);
}

function somFim() {
  [520, 440, 330, 220].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'triangle', 0.08), i * 130);
  });
}

const estado = {
  rodando: false,
  acabou: false,
  pontos: 0,
  tempo: DURACAO,
  combo: 0,
  melhorCombo: 0,
  disparos: 0,
  acertos: 0,
  pessoas: [],
  particulas: [],
  respingos: [],
  ondas: [],
  textos: [],
  tiros: [],
  ataques: [],
  tintaTela: [],
  cooldown: 0,
  spawnT: 0.4,
  tremor: 0,
  recuo: 0,
  entradaT: 0,
  mira: { x: LARGURA / 2, y: ALTURA / 2 },
  cam: { x: 0, y: 0, passo: 0, andando: false },
};

function atualizarHUD() {
  if (els.pontos) els.pontos.textContent = String(estado.pontos);
  if (els.tempo) els.tempo.textContent = String(Math.ceil(estado.tempo));
  if (els.combo) els.combo.textContent = `x${Math.max(1, estado.combo)}`;
  if (els.precisao) {
    const precisao = estado.disparos > 0
      ? Math.round((estado.acertos / estado.disparos) * 100)
      : 100;
    els.precisao.textContent = `${precisao}%`;
  }
}

function iniciarJogo() {
  estado.rodando = true;
  estado.acabou = false;
  estado.pontos = 0;
  estado.tempo = DURACAO;
  estado.combo = 0;
  estado.melhorCombo = 0;
  estado.disparos = 0;
  estado.acertos = 0;
  estado.pessoas = [];
  estado.particulas = [];
  estado.respingos = [];
  estado.ondas = [];
  estado.textos = [];
  estado.tiros = [];
  estado.ataques = [];
  estado.tintaTela = [];
  estado.cooldown = 0.25;
  estado.spawnT = 0.35;
  estado.tremor = 0;
  estado.recuo = 0;
  estado.entradaT = 0.9;
  estado.mira.x = LARGURA / 2;
  estado.mira.y = ALTURA / 2;
  estado.cam.x = 0;
  estado.cam.y = 0;
  estado.cam.passo = 0;
  estado.cam.andando = false;
  for (let i = 0; i < 2; i += 1) spawnPessoa();
  atualizarHUD();
}

function spawnPessoa() {
  if (estado.pessoas.length >= 9) return;
  const progresso = 1 - estado.tempo / DURACAO;
  const escala = realAleatorio(0.72, 0.98);
  const yBase = 478 + (escala - 0.72) * 300;
  const daEsquerda = Math.random() < 0.5;
  const direcao = daEsquerda ? 1 : -1;
  const vilao = Math.random() < 0.42;
  const velocidade = realAleatorio(44, 82) * (0.85 + progresso * 0.55) * (vilao ? 1.08 : 1);

  estado.pessoas.push({
    x: daEsquerda ? estado.cam.x - 80 : estado.cam.x + LARGURA + 80,
    yBase,
    escala,
    dir: direcao,
    vx: direcao * velocidade,
    fase: realAleatorio(0, Math.PI * 2),
    corCamisa: vilao
      ? escolher(['#1f2937', '#111827', '#312e81', '#3f3f46', '#4c1d95'])
      : escolher(CORES_CAMISA),
    corCalca: vilao
      ? escolher(['#09090b', '#1e1b4b', '#27272a', '#3f3f46'])
      : escolher(CORES_CALCA),
    corPele: escolher(CORES_PELE),
    corCabelo: vilao ? escolher(['#111827', '#1c1917']) : escolher(CORES_CABELO),
    temCap: !vilao && Math.random() < 0.32,
    corCap: escolher(['#111827', '#1d4ed8', '#065f46', '#7c3aed']),
    vilao,
    corMascara: escolher(['#111827', '#312e81', '#7f1d1d', '#0f766e']),
    tempoTiro: realAleatorio(1.8, 3.4),
    tiroRecuo: 0,
    corTinta: null,
    atingido: false,
    idade: 0,
    pontos: Math.round((vilao ? 150 : 90) * escala),
  });
}

const ESCALA_ARMA_JOGADOR = 2.4;

function geometriaArmaJogador() {
  const cam = estado.cam;
  const bobX = cam.andando ? Math.sin(cam.passo) * 9 : 0;
  const bobY = cam.andando ? Math.abs(Math.cos(cam.passo)) * 8 : 0;
  const subidaEntrada = estado.entradaT > 0 ? (estado.entradaT / 0.9) * 130 : 0;
  const baseX = LARGURA / 2 + bobX;
  const baseY = ALTURA - 26 + bobY + subidaEntrada;
  const dx = estado.mira.x - baseX;
  const dy = estado.mira.y - baseY;
  let ang = Math.atan2(dy, dx);
  const minAng = -Math.PI + 0.24;
  const maxAng = -0.24;
  if (ang > maxAng || ang < minAng) {
    ang = dx < 0 ? minAng : maxAng;
  }
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const E = ESCALA_ARMA_JOGADOR;
  const ponto = (lx, ly) => ({
    x: baseX + c * lx * E - s * ly * E,
    y: baseY + s * lx * E + c * ly * E,
  });
  const grip = ponto(8, 15);
  const fore = ponto(29, 7);
  const muzzle = ponto(48, 0);
  return {
    baseX,
    baseY,
    ang,
    grip,
    fore,
    muzzle,
    muzzleX: muzzle.x,
    muzzleY: muzzle.y,
  };
}

function desenharMarcadorPaintball(ctx, corDestaque, escala = 1) {
  ctx.save();
  ctx.scale(escala, escala);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;

  // Cilindro de ar comprimido
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(-17, 2, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(-19, 0, 6, 2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Corpo / culatra
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.lineTo(27, -7);
  ctx.lineTo(30, -4);
  ctx.lineTo(30, 5);
  ctx.lineTo(25, 8);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Painel colorido
  ctx.fillStyle = corDestaque;
  ctx.beginPath();
  ctx.moveTo(1, -5);
  ctx.lineTo(19, -5);
  ctx.lineTo(19, 5);
  ctx.lineTo(1, 5);
  ctx.closePath();
  ctx.fill();

  // Trilho e mira
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(8, -10, 24, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(26, -13, 4, 4);

  // Cano
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(30, -3.5, 18, 7);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(31, -1.2, 14, 2.4);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(44, -4.5, 5, 9);

  // Hopper com bolinhas de tinta
  ctx.fillStyle = 'rgba(226,232,240,0.75)';
  ctx.beginPath();
  ctx.ellipse(10, -16, 11, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const coresBolinhas = ['#facc15', '#38bdf8', '#f472b6', '#a3e635'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = coresBolinhas[i];
    ctx.beginPath();
    ctx.arc(3 + i * 4.6, -16 + (i % 2) * 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = corDestaque;
  ctx.beginPath();
  ctx.ellipse(10, -23, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gatilho e cabo
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 8);
  ctx.quadraticCurveTo(18, 16, 23, 8);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(4, 8);
  ctx.lineTo(13, 8);
  ctx.lineTo(10, 22);
  ctx.lineTo(1, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function desenharArmaJogador(ctx) {
  const geo = geometriaArmaJogador();
  const recuo = estado.recuo;

  const ombroEsq = { x: LARGURA / 2 - 155, y: ALTURA + 65 };
  const cotovEsq = {
    x: ombroEsq.x + (geo.fore.x - ombroEsq.x) * 0.52,
    y: ombroEsq.y + (geo.fore.y - ombroEsq.y) * 0.52 + 24,
  };
  const ombroDir = { x: LARGURA / 2 + 145, y: ALTURA + 65 };
  const cotovDir = {
    x: ombroDir.x + (geo.grip.x - ombroDir.x) * 0.52,
    y: ombroDir.y + (geo.grip.y - ombroDir.y) * 0.52 + 24,
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Braço de apoio (esquerdo)
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.moveTo(ombroEsq.x, ombroEsq.y);
  ctx.lineTo(cotovEsq.x, cotovEsq.y);
  ctx.stroke();
  ctx.strokeStyle = '#d99a6c';
  ctx.lineWidth = 25;
  ctx.beginPath();
  ctx.moveTo(cotovEsq.x, cotovEsq.y);
  ctx.lineTo(geo.fore.x, geo.fore.y);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(geo.fore.x, geo.fore.y, 16, 0, Math.PI * 2);
  ctx.fill();

  // Braço do gatilho (direito)
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.moveTo(ombroDir.x, ombroDir.y);
  ctx.lineTo(cotovDir.x, cotovDir.y);
  ctx.stroke();
  ctx.strokeStyle = '#f2c6a0';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(cotovDir.x, cotovDir.y);
  ctx.lineTo(geo.grip.x, geo.grip.y);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(geo.grip.x, geo.grip.y, 17, 0, Math.PI * 2);
  ctx.fill();

  // Marcador
  ctx.translate(
    geo.baseX - Math.cos(geo.ang) * recuo * 9,
    geo.baseY - Math.sin(geo.ang) * recuo * 9,
  );
  ctx.rotate(geo.ang);
  desenharMarcadorPaintball(ctx, '#fb923c', ESCALA_ARMA_JOGADOR);

  if (recuo > 0) {
    ctx.save();
    ctx.globalAlpha = recuo;
    const bocaX = 50 * ESCALA_ARMA_JOGADOR + recuo * 12;
    const brilho = ctx.createRadialGradient(bocaX, 0, 2, bocaX, 0, 26 + recuo * 18);
    brilho.addColorStop(0, '#fff7cc');
    brilho.addColorStop(0.35, 'rgba(250,204,21,0.85)');
    brilho.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = brilho;
    ctx.beginPath();
    ctx.arc(bocaX, 0, 26 + recuo * 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function pintarPessoa(pessoa) {
  pessoa.atingido = true;
  pessoa.corTinta = escolher(CORES_TINTA);
  pessoa.vx *= 2.6;
  const cy = pessoa.yBase - 68 * pessoa.escala;

  for (let i = 0; i < 22; i += 1) {
    const cor = i % 3 === 0 ? pessoa.corTinta : escolher(CORES_TINTA);
    criarParticula(pessoa.x, cy, cor);
  }
  estado.ondas.push({
    x: pessoa.x,
    y: cy,
    raio: 18 * pessoa.escala,
    maxRaio: 68 * pessoa.escala,
    idade: 0,
    vida: 0.38,
    cor: pessoa.corTinta,
  });
}

function atirar() {
  estado.disparos += 1;
  estado.cooldown = 0.16;
  estado.recuo = 1;
  somTiro();

  const mx = estado.mira.x + estado.cam.x;
  const my = estado.mira.y + estado.cam.y;
  let alvo = null;
  let melhorDistancia = Infinity;

  for (const pessoa of estado.pessoas) {
    if (pessoa.atingido) continue;
    const cx = pessoa.x;
    const cy = pessoa.yBase - 68 * pessoa.escala;
    const dx = (mx - cx) / (30 * pessoa.escala);
    const dy = (my - cy) / (65 * pessoa.escala);
    const distancia = Math.hypot(mx - cx, my - cy);
    if (dx * dx + dy * dy <= 1.15 && distancia < melhorDistancia) {
      melhorDistancia = distancia;
      alvo = pessoa;
    }
  }

  const geo = geometriaArmaJogador();
  estado.tiros.push({
    x1: geo.muzzleX,
    y1: geo.muzzleY,
    x2: alvo ? alvo.x - estado.cam.x : estado.mira.x,
    y2: alvo ? alvo.yBase - 68 * alvo.escala - estado.cam.y : estado.mira.y,
    cor: escolher(CORES_TINTA),
    idade: 0,
    vida: 0.13,
  });

  if (alvo) {
    estado.acertos += 1;
    estado.combo += 1;
    estado.melhorCombo = Math.max(estado.melhorCombo, estado.combo);
    pintarPessoa(alvo);
    const multiplicador = 1 + Math.min(4, estado.combo - 1) * 0.25;
    const ganho = Math.round(alvo.pontos * multiplicador);
    estado.pontos += ganho;

    estado.textos.push({
      x: alvo.x,
      y: alvo.yBase - 130 * alvo.escala,
      texto: `${alvo.vilao ? 'VILÃO ' : ''}+${ganho}`,
      cor: alvo.corTinta,
      idade: 0,
      vida: 0.8,
    });
    if (estado.combo >= 2) {
      estado.textos.push({
        x: alvo.x,
        y: alvo.yBase - 156 * alvo.escala,
        texto: `COMBO x${estado.combo}`,
        cor: '#facc15',
        idade: 0,
        vida: 0.65,
      });
    }
    estado.tremor = Math.min(1, 0.25 + estado.combo * 0.04);
    somAcerto();
  } else {
    estado.combo = 0;
    estado.respingos.push({
      x: mx,
      y: my,
      cor: escolher(CORES_TINTA),
      raio: realAleatorio(7, 13),
      idade: 0,
      vida: 0.85,
    });
    for (let i = 0; i < 3; i += 1) criarParticula(mx, my, '#f8fafc', 0.3);
    somErro();
  }
}

function atualizarEfeitos(dt) {
  for (let i = estado.particulas.length - 1; i >= 0; i -= 1) {
    const p = estado.particulas[i];
    p.idade += dt;
    if (p.idade >= p.vida) {
      estado.particulas.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
    p.rot += p.giro * dt;
  }

  for (let i = estado.respingos.length - 1; i >= 0; i -= 1) {
    const r = estado.respingos[i];
    r.idade += dt;
    if (r.idade >= r.vida) estado.respingos.splice(i, 1);
  }

  for (let i = estado.ondas.length - 1; i >= 0; i -= 1) {
    const onda = estado.ondas[i];
    onda.idade += dt;
    if (onda.idade >= onda.vida) estado.ondas.splice(i, 1);
  }

  for (let i = estado.textos.length - 1; i >= 0; i -= 1) {
    const texto = estado.textos[i];
    texto.idade += dt;
    if (texto.idade >= texto.vida) estado.textos.splice(i, 1);
  }

  for (let i = estado.tiros.length - 1; i >= 0; i -= 1) {
    const tiro = estado.tiros[i];
    tiro.idade += dt;
    if (tiro.idade >= tiro.vida) estado.tiros.splice(i, 1);
  }

  for (let i = estado.ataques.length - 1; i >= 0; i -= 1) {
    const ataque = estado.ataques[i];
    if (ataque.pessoa.atingido) {
      estado.ataques.splice(i, 1);
      continue;
    }
    ataque.idade += dt;
    if (ataque.idade >= ataque.vida) {
      if (estado.rodando) {
        estado.tintaTela.push({
          x: ataque.x2 - estado.cam.x,
          y: ataque.y2 - estado.cam.y,
          cor: ataque.cor,
          raio: realAleatorio(42, 64),
          idade: 0,
          vida: 1.05,
        });
        estado.tempo = Math.max(0, estado.tempo - 3);
        estado.combo = 0;
        estado.tremor = 1;
        somImpactoInimigo();
      }
      estado.ataques.splice(i, 1);
    }
  }

  for (let i = estado.tintaTela.length - 1; i >= 0; i -= 1) {
    const tinta = estado.tintaTela[i];
    tinta.idade += dt;
    if (tinta.idade >= tinta.vida) estado.tintaTela.splice(i, 1);
  }
}

function atualizar(dt) {
  atualizarEfeitos(dt);
  estado.tremor = Math.max(0, estado.tremor - dt * 3);
  estado.recuo = Math.max(0, estado.recuo - dt * 5);
  estado.entradaT = Math.max(0, estado.entradaT - dt);

  if (!estado.rodando) return;

  estado.tempo = Math.max(0, estado.tempo - dt);
  estado.cooldown = Math.max(0, estado.cooldown - dt);

  const cam = estado.cam;
  let movX = 0;
  let movY = 0;
  if (entrada.pressionada('KeyA') || comandos.esquerda) movX -= 1;
  if (entrada.pressionada('KeyD') || comandos.direita) movX += 1;
  if (entrada.pressionada('KeyW') || comandos.frente) movY -= 1;
  if (entrada.pressionada('KeyS') || comandos.tras) movY += 1;
  if (movX !== 0 || movY !== 0) {
    const fator = Math.hypot(movX, movY);
    movX /= fator;
    movY /= fator;
    cam.x = limitar(cam.x + movX * 270 * dt, -160, 160);
    cam.y = limitar(cam.y + movY * 190 * dt, -42, 42);
    cam.passo += dt * 10;
    cam.andando = true;
  } else {
    cam.andando = false;
  }

  const ponteiro = entrada.ponteiro;
  if (ponteiro.dentro || ponteiro.pressionado) {
    estado.mira.x = ponteiro.x;
    estado.mira.y = ponteiro.y;
  }

  const velocidadeMira = 460;
  if (entrada.pressionada('ArrowLeft') || entrada.pressionada('KeyA')) {
    estado.mira.x -= velocidadeMira * dt;
  }
  if (entrada.pressionada('ArrowRight') || entrada.pressionada('KeyD')) {
    estado.mira.x += velocidadeMira * dt;
  }
  if (entrada.pressionada('ArrowUp') || entrada.pressionada('KeyW')) {
    estado.mira.y -= velocidadeMira * dt;
  }
  if (entrada.pressionada('ArrowDown') || entrada.pressionada('KeyS')) {
    estado.mira.y += velocidadeMira * dt;
  }
  estado.mira.x = limitar(estado.mira.x, 0, LARGURA);
  estado.mira.y = limitar(estado.mira.y, 0, ALTURA);

  if ((ponteiro.pressionado || entrada.pressionada('Space')) && estado.cooldown <= 0) {
    atirar();
  }

  estado.spawnT -= dt;
  if (estado.spawnT <= 0) {
    const progresso = 1 - estado.tempo / DURACAO;
    estado.spawnT = Math.max(0.34, realAleatorio(0.58, 0.95) - progresso * 0.24);
    spawnPessoa();
  }

  for (let i = estado.pessoas.length - 1; i >= 0; i -= 1) {
    const pessoa = estado.pessoas[i];
    pessoa.idade += dt;
    pessoa.x += pessoa.vx * dt;
    if (pessoa.tiroRecuo > 0) pessoa.tiroRecuo = Math.max(0, pessoa.tiroRecuo - dt * 4);

    if (pessoa.vilao && !pessoa.atingido && pessoa.x > estado.cam.x + 80 && pessoa.x < estado.cam.x + LARGURA - 80) {
      pessoa.tempoTiro -= dt;
      if (pessoa.tempoTiro <= 0) {
        pessoa.tempoTiro = realAleatorio(2.4, 4.2);
        pessoa.tiroRecuo = 1;
        estado.ataques.push({
          pessoa,
          x1: pessoa.x + pessoa.dir * 56 * pessoa.escala,
          y1: pessoa.yBase - 88 * pessoa.escala,
          x2: estado.cam.x + LARGURA / 2 + realAleatorio(-190, 190),
          y2: estado.cam.y + ALTURA * 0.58 + realAleatorio(-80, 80),
          cor: escolher(CORES_TINTA),
          idade: 0,
          vida: 0.75,
        });
        somTiroInimigo();
      }
    }

    if (pessoa.x < estado.cam.x - 120 || pessoa.x > estado.cam.x + LARGURA + 120) {
      estado.pessoas.splice(i, 1);
    }
  }

  if (estado.tempo <= 0) {
    estado.rodando = false;
    estado.acabou = true;
    estado.combo = 0;
    somFim();
  }

  atualizarHUD();
}

function desenharFundo(ctx, tempo) {
  // Céu
  const ceu = ctx.createLinearGradient(0, 0, 0, 440);
  ceu.addColorStop(0, '#2563eb');
  ceu.addColorStop(0.55, '#7dd3fc');
  ceu.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = ceu;
  ctx.fillRect(-240, -120, LARGURA + 480, 560);

  // Sol com brilho
  const solX = 790;
  const solY = 105;
  const brilho = ctx.createRadialGradient(solX, solY, 10, solX, solY, 160);
  brilho.addColorStop(0, 'rgba(255,247,200,0.95)');
  brilho.addColorStop(0.28, 'rgba(253,224,71,0.52)');
  brilho.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = brilho;
  ctx.beginPath();
  ctx.arc(solX, solY, 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(solX, solY, 38, 0, Math.PI * 2);
  ctx.fill();

  // Nuvens em camadas
  for (let i = 0; i < 7; i += 1) {
    const cx = ((i * 190 - tempo * (6 + (i % 3) * 2)) % (LARGURA + 300)) - 150;
    const cy = 58 + (i % 4) * 38;
    const alpha = 0.32 + (i % 3) * 0.12;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 30, cy - 10, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 28, cy + 2, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Montanhas distantes
  ctx.fillStyle = 'rgba(100,116,139,0.28)';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(120, 300);
  ctx.lineTo(240, 390);
  ctx.lineTo(390, 260);
  ctx.lineTo(540, 390);
  ctx.lineTo(700, 290);
  ctx.lineTo(850, 390);
  ctx.lineTo(960, 330);
  ctx.lineTo(960, 430);
  ctx.closePath();
  ctx.fill();

  // Morros verdes
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(180, 330, 360, 430);
  ctx.quadraticCurveTo(590, 320, 780, 430);
  ctx.quadraticCurveTo(890, 365, 960, 430);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(22,101,52,0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(240, 350, 480, 430);
  ctx.quadraticCurveTo(720, 345, 960, 430);
  ctx.lineTo(960, 430);
  ctx.closePath();
  ctx.fill();

  // Árvores no horizonte
  for (let i = -3; i < 17; i += 1) {
    const tx = i * 79 + 35;
    const th = 26 + (i % 4) * 7;
    ctx.fillStyle = '#166534';
    ctx.fillRect(tx - 3, 432 - th * 0.45, 6, th * 0.45);
    ctx.fillStyle = i % 2 ? '#15803d' : '#166534';
    ctx.beginPath();
    ctx.moveTo(tx, 432 - th);
    ctx.lineTo(tx - 16, 432 - th * 0.35);
    ctx.lineTo(tx + 16, 432 - th * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  // Campo de paintball com faixas em perspectiva
  const campo = ctx.createLinearGradient(0, 420, 0, ALTURA);
  campo.addColorStop(0, '#4ade80');
  campo.addColorStop(1, '#15803d');
  ctx.fillStyle = campo;
  ctx.fillRect(-240, 420, LARGURA + 480, ALTURA - 420 + 160);

  ctx.save();
  ctx.globalAlpha = 0.13;
  for (let i = -8; i <= 8; i += 1) {
    ctx.fillStyle = i % 2 ? '#052e16' : '#bbf7d0';
    const xTop = LARGURA / 2 + i * 70;
    const xBottom = LARGURA / 2 + i * 190;
    ctx.beginPath();
    ctx.moveTo(xTop - 18, 420);
    ctx.lineTo(xTop + 18, 420);
    ctx.lineTo(xBottom + 60, ALTURA);
    ctx.lineTo(xBottom - 60, ALTURA);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-240, 420);
  ctx.lineTo(LARGURA + 240, 420);
  ctx.stroke();

  // Bunkers de paintball ao fundo
  const bunkers = [
    { x: 150, y: 438, r: 42, cor: '#f97316' },
    { x: 420, y: 432, r: 34, cor: '#38bdf8' },
    { x: 700, y: 440, r: 46, cor: '#a3e635' },
    { x: 880, y: 434, r: 30, cor: '#c084fc' },
  ];
  for (const b of bunkers) {
    ctx.fillStyle = 'rgba(15,23,42,0.2)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, b.r, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.cor;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, b.r, b.r * 0.55, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(b.x - b.r * 0.25, b.y - b.r * 0.22, b.r * 0.35, b.r * 0.15, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function desenharRespingos(ctx) {
  for (const r of estado.respingos) {
    const progresso = r.idade / r.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.fillStyle = r.cor;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.raio * (0.8 + progresso * 0.4), 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const ang = (Math.PI * 2 * i) / 4 + r.raio;
      ctx.beginPath();
      ctx.arc(
        r.x + Math.cos(ang) * r.raio * 1.45,
        r.y + Math.sin(ang) * r.raio * 1.45,
        r.raio * 0.28,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

function desenharFormaArredondada(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function desenharBracoPerfil(ctx, ombroX, ombroY, cotoveloX, cotoveloY, maoX, maoY, corPele, corCamisa) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = corCamisa;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(ombroX, ombroY);
  ctx.lineTo(cotoveloX, cotoveloY);
  ctx.stroke();

  ctx.strokeStyle = corPele;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cotoveloX, cotoveloY);
  ctx.lineTo(maoX, maoY);
  ctx.stroke();
}

function desenharPessoa(ctx, p) {
  const s = p.escala;
  ctx.save();
  ctx.translate(p.x, p.yBase);
  ctx.scale(p.dir * s, s);

  // Sombra no chão
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const correndo = p.atingido;
  const fase = p.idade * (correndo ? 15 : 9.5) + p.fase;

  // Pernas com articulação nos joelhos
  for (const [lado, offset] of [[-1, 0], [1, Math.PI]]) {
    const swing = Math.sin(fase + offset);
    const lift = Math.max(0, Math.cos(fase + offset)) * (correndo ? 11 : 6);
    const quadrilX = -2;
    const quadrilY = -58;
    const peX = quadrilX + swing * (correndo ? 20 : 14) + 2;
    const peY = -3 - lift;
    const joelhoX = (quadrilX + peX) / 2 + (swing > 0 ? 6 : -2);
    const joelhoY = (quadrilY + peY) / 2 - 2;

    ctx.strokeStyle = p.corCalca;
    ctx.lineWidth = lado === -1 ? 13 : 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(quadrilX, quadrilY);
    ctx.lineTo(joelhoX, joelhoY);
    ctx.lineTo(peX, peY);
    ctx.stroke();

    ctx.fillStyle = lado === -1 ? '#111827' : '#1f2937';
    ctx.beginPath();
    ctx.ellipse(peX + 5, peY + 1, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(peX + 7, peY - 1, 5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tronco / camiseta
  ctx.fillStyle = p.corCamisa;
  desenharFormaArredondada(ctx, -15, -110, 31, 56, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  desenharFormaArredondada(ctx, -15, -110, 12, 56, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-9, -96, 19, 4);

  // Tinta no corpo quando atingido
  if (p.atingido && p.corTinta) {
    ctx.fillStyle = p.corTinta;
    ctx.beginPath();
    ctx.ellipse(-1, -86, 11, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, -74, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, -113, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Braços e arma
  if (p.atingido) {
    desenharBracoPerfil(ctx, -4, -100, -12, -120, -8, -138, p.corPele, p.corCamisa);
    desenharBracoPerfil(ctx, 8, -100, 18, -122, 12, -142, p.corPele, p.corCamisa);
    ctx.fillStyle = p.corPele;
    ctx.beginPath();
    ctx.arc(-8, -138, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(12, -142, 6, 0, Math.PI * 2);
    ctx.fill();

    // Arma derrubada no chão
    ctx.save();
    ctx.translate(-24, -2);
    ctx.rotate(0.12);
    desenharMarcadorPaintball(ctx, p.corCamisa, 0.72);
    ctx.restore();
  } else {
    const maoGripX = 28;
    const maoGripY = -77;
    const maoForeX = 45;
    const maoForeY = -83;

    desenharBracoPerfil(ctx, -4, -101, 9, -84, maoGripX, maoGripY, p.corPele, p.corCamisa);
    desenharBracoPerfil(ctx, 6, -100, 25, -98, maoForeX, maoForeY, p.corPele, p.corCamisa);

    ctx.save();
    ctx.translate(22, -88);
    desenharMarcadorPaintball(ctx, p.corCamisa, 0.78);
    ctx.restore();

    ctx.fillStyle = p.corPele;
    ctx.beginPath();
    ctx.arc(maoGripX, maoGripY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(maoForeX, maoForeY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (p.tiroRecuo > 0) {
      ctx.save();
      ctx.globalAlpha = p.tiroRecuo;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(60, -88, 8 + p.tiroRecuo * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Pescoço
  ctx.fillStyle = p.corPele;
  ctx.fillRect(-4, -116, 13, 11);

  // Cabeça em perfil
  const hx = 2;
  const hy = -127;
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(hx, hy, 18, 0, Math.PI * 2);
  ctx.fill();

  // Nariz e orelha
  ctx.beginPath();
  ctx.ellipse(hx + 17, hy + 3, 5, 4.3, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx - 8, hy + 2, 4.2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hx - 8, hy + 2, 2.5, -1, 1.8);
  ctx.stroke();

  // Cabelo ou boné
  if (p.temCap) {
    ctx.fillStyle = p.corCap;
    ctx.beginPath();
    ctx.arc(hx, hy - 3, 18.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(hx + 4, hy - 6, 21, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(hx + 2, hy - 11, 8, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.corCabelo;
    ctx.beginPath();
    ctx.arc(hx, hy - 3, 18.5, Math.PI * 1.04, Math.PI * 1.96);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx - 10, hy - 1, 10, 13, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rosto: vilão mascarado ou pessoa normal
  if (p.vilao) {
    ctx.fillStyle = p.corMascara;
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy + 4);
    ctx.quadraticCurveTo(hx + 2, hy + 18, hx + 17, hy + 4);
    ctx.lineTo(hx + 15, hy - 1);
    ctx.quadraticCurveTo(hx + 2, hy + 7, hx - 11, hy - 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy - 4, 7, 4, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(hx + 6, hy - 6, 3, 1.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 10);
    ctx.lineTo(hx + 14, hy - 7);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy - 3, 4.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(hx + 9.5, hy - 3, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.corCabelo;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + 3, hy - 9);
    ctx.lineTo(hx + 13, hy - 7.5);
    ctx.stroke();

    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    if (p.atingido) {
      ctx.beginPath();
      ctx.arc(hx + 9, hy + 9, 3.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(hx + 8, hy + 7, 4, 0.1 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }

  // Tinta no rosto quando atingido
  if (p.atingido && p.corTinta) {
    ctx.fillStyle = p.corTinta;
    ctx.beginPath();
    ctx.arc(hx + 10, hy - 12, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function desenharPessoas(ctx) {
  const ordenadas = [...estado.pessoas].sort((a, b) => a.yBase - b.yBase);
  for (const pessoa of ordenadas) desenharPessoa(ctx, pessoa);
}

function desenharEfeitos(ctx) {
  for (const ataque of estado.ataques) {
    const progresso = Math.min(1, ataque.idade / ataque.vida);
    const x = ataque.x1 + (ataque.x2 - ataque.x1) * progresso;
    const y = ataque.y1 + (ataque.y2 - ataque.y1) * progresso;
    const raio = 4 + progresso * 10;

    ctx.save();
    ctx.strokeStyle = ataque.cor;
    ctx.globalAlpha = 0.28 * (1 - progresso * 0.5);
    ctx.lineWidth = 2 + progresso * 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ataque.x1, ataque.y1);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.globalAlpha = 0.95;
    ctx.fillStyle = ataque.cor;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(x - raio * 0.3, y - raio * 0.3, raio * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const onda of estado.ondas) {
    const progresso = onda.idade / onda.vida;
    const raio = onda.raio + (onda.maxRaio - onda.raio) * progresso;
    ctx.save();
    ctx.globalAlpha = 1 - progresso;
    ctx.strokeStyle = onda.cor;
    ctx.lineWidth = 4 * (1 - progresso) + 1;
    ctx.beginPath();
    ctx.arc(onda.x, onda.y, raio, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of estado.particulas) {
    const alfa = 1 - p.idade / p.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alfa);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.cor;
    if (p.tipo === 'quad') {
      ctx.fillRect(-p.tamanho / 2, -p.tamanho / 2, p.tamanho, p.tamanho);
    } else if (p.tipo === 'circ') {
      ctx.beginPath();
      ctx.arc(0, 0, p.tamanho / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -p.tamanho / 2);
      ctx.lineTo(p.tamanho / 2, 0);
      ctx.lineTo(0, p.tamanho / 2);
      ctx.lineTo(-p.tamanho / 2, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  for (const texto of estado.textos) {
    const progresso = texto.idade / texto.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.strokeText(texto.texto, texto.x, texto.y - progresso * 42);
    ctx.fillStyle = texto.cor;
    ctx.fillText(texto.texto, texto.x, texto.y - progresso * 42);
    ctx.restore();
  }
}

function desenharTiros(ctx) {
  for (const tiro of estado.tiros) {
    const progresso = Math.min(1, tiro.idade / tiro.vida);
    const x = tiro.x1 + (tiro.x2 - tiro.x1) * progresso;
    const y = tiro.y1 + (tiro.y2 - tiro.y1) * progresso;

    ctx.save();
    ctx.globalAlpha = 0.35 * (1 - progresso);
    ctx.strokeStyle = tiro.cor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tiro.x1, tiro.y1);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.globalAlpha = 1 - progresso * 0.25;
    ctx.fillStyle = tiro.cor;
    ctx.beginPath();
    ctx.arc(x, y, 4.5 + progresso * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(x - 1.5, y - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function desenharMira(ctx) {
  const { x, y } = estado.mira;
  const pulso = estado.recuo * 6;

  ctx.save();
  ctx.translate(x, y);

  if (estado.recuo > 0) {
    ctx.globalAlpha = estado.recuo * 0.5;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 8 + estado.recuo * 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15 + pulso, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * (22 + pulso), 0);
    ctx.lineTo(lado * (34 + pulso), 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, lado * (22 + pulso));
    ctx.lineTo(0, lado * (34 + pulso));
    ctx.stroke();
  }

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharTintaTela(ctx) {
  for (const tinta of estado.tintaTela) {
    const progresso = tinta.idade / tinta.vida;
    const alfa = Math.max(0, (1 - progresso) * 0.7);
    const raio = tinta.raio * (0.85 + progresso * 0.35);

    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.fillStyle = tinta.cor;
    ctx.beginPath();
    ctx.arc(tinta.x, tinta.y, raio, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i += 1) {
      const ang = (Math.PI * 2 * i) / 7 + tinta.x * 0.01;
      const dist = raio * (1.15 + (i % 3) * 0.25);
      const r = raio * (0.12 + (i % 2) * 0.08);
      ctx.beginPath();
      ctx.arc(
        tinta.x + Math.cos(ang) * dist,
        tinta.y + Math.sin(ang) * dist,
        r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

function desenharOverlay(ctx, titulo, linhas) {
  ctx.fillStyle = 'rgba(4, 10, 26, 0.84)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 50px system-ui, sans-serif';
  ctx.fillText(titulo, LARGURA / 2, ALTURA / 2 - 68);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 19px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, LARGURA / 2, ALTURA / 2 - 2 + i * 32);
  });
}

function desenhar(ctx, _delta, tempo) {
  ctx.save();
  if (estado.tremor > 0) {
    ctx.translate(
      (Math.random() - 0.5) * estado.tremor * 10,
      (Math.random() - 0.5) * estado.tremor * 10,
    );
  }

  // Fundo com parallax leve
  ctx.save();
  ctx.translate(-estado.cam.x * 0.28, -estado.cam.y * 0.22);
  desenharFundo(ctx, tempo);
  ctx.restore();

  // Mundo (desloca conforme você anda pelo campo)
  ctx.save();
  ctx.translate(-estado.cam.x, -estado.cam.y);
  desenharRespingos(ctx);
  desenharPessoas(ctx);
  desenharEfeitos(ctx);
  ctx.restore();

  if (estado.rodando) {
    desenharTiros(ctx);
    desenharArmaJogador(ctx);
    desenharMira(ctx);
  }
  ctx.restore();

  const vinheta = ctx.createRadialGradient(
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.35,
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.85,
  );
  vinheta.addColorStop(0, 'rgba(0,0,0,0)');
  vinheta.addColorStop(1, 'rgba(2,6,23,0.35)');
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  desenharTintaTela(ctx);

  if (estado.rodando && estado.entradaT > 0) {
    const p = Math.min(1, estado.entradaT / 0.9);
    ctx.save();
    ctx.fillStyle = `rgba(4,10,26,${p * 0.8})`;
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    ctx.globalAlpha = Math.min(1, p * 1.35);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText('ENTRANDO NO CAMPO...', LARGURA / 2, ALTURA / 2 - 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Prepare o marcador!', LARGURA / 2, ALTURA / 2 + 28);
    ctx.restore();
  }

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'TIRO COM PESSOAS', [
      'Você está dentro do campo de paintball!',
      'WASD ou botões movem você · Mouse/dedo ou setas miram',
      'Clique/toque ou Espaço atira · cuidado com os vilões!',
      'Clique/toque para começar',
    ]);
  } else if (estado.acabou) {
    const precisao = estado.disparos > 0
      ? Math.round((estado.acertos / estado.disparos) * 100)
      : 100;
    desenharOverlay(ctx, 'FIM DE JOGO', [
      `Pontos: ${estado.pontos}`,
      `Precisão: ${precisao}% · Melhor combo: x${Math.max(1, estado.melhorCombo)}`,
      'Clique/toque para jogar de novo',
    ]);
  }
}

const btnTelaCheia = document.querySelector('#btn-tela-cheia');

function atualizarBotaoTelaCheia() {
  if (!btnTelaCheia) return;
  const ativo = !!(document.fullscreenElement || document.webkitFullscreenElement);
  btnTelaCheia.textContent = ativo ? '✕ Sair da tela cheia' : '⛶ Tela cheia';
  if (ativo && !estado.rodando) {
    initAudio();
    iniciarJogo();
  }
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
    // navegador pode bloquear tela cheia fora de um gesto do usuário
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

canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (!estado.rodando) iniciarJogo();
});

window.addEventListener('keydown', (evento) => {
  if (evento.key === ' ' || evento.key === 'Enter') {
    initAudio();
    if (!estado.rodando) iniciarJogo();
  }
});

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

atualizarHUD();
motor.iniciar();
