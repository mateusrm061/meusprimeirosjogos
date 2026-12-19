import {
  criarMotor,
  criarEntrada,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 960;
const ALTURA = 600;

const GOL = { x: 200, y: 110, w: 560, h: 210 };
const MIRA_LIMITES = { minX: 225, maxX: 735, minY: 135, maxY: 292 };
const BOLA_INICIO = { x: 480, y: 520 };
const GOLEIRO_CASA = { x: 480, y: 258 };
const GOLEIRO_DIVES = {
  '-1': { x: 342, y: 218 },
  0: { x: 480, y: 232 },
  1: { x: 618, y: 218 },
};

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  gols: document.querySelector('#gols'),
  defesas: document.querySelector('#defesas'),
  cobrancas: document.querySelector('#cobrancas'),
};

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });
const comandos = { miraX: 0, miraY: 0 };
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

let audioCtx = null;
const CHAVE_BOLA_DOURADA = 'penaltis_bola_dourada';
let bolaDourada = false;

function carregarExtras() {
  try {
    bolaDourada = localStorage.getItem(CHAVE_BOLA_DOURADA) === '1';
  } catch {
    bolaDourada = false;
  }
}
window.addEventListener('storage', carregarExtras);
carregarExtras();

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

function somChute() {
  tocar(170, 0.09, 'triangle', 0.13, -70);
}
function somGol() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'triangle', 0.09), i * 105);
  });
}
function somDefesa() {
  tocar(230, 0.12, 'square', 0.08, -80);
  setTimeout(() => tocar(170, 0.16, 'triangle', 0.07, -50), 70);
}
function somFim() {
  [660, 660, 520].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.2, 'square', 0.07), i * 180);
  });
}

const estado = {
  rodando: false,
  acabou: false,
  gols: 0,
  defesas: 0,
  cobrancas: 0,
  fase: 'mira',
  tempoFase: 0,
  mira: { x: 480, y: 220 },
  chute: null,
  banner: '',
  corBanner: '#facc15',
  bannerT: 0,
  particulas: [],
  tempo: 0,
};

function clampMira() {
  estado.mira.x = limitar(estado.mira.x, MIRA_LIMITES.minX, MIRA_LIMITES.maxX);
  estado.mira.y = limitar(estado.mira.y, MIRA_LIMITES.minY, MIRA_LIMITES.maxY);
}

function atualizarHUD() {
  if (els.gols) els.gols.textContent = String(estado.gols);
  if (els.defesas) els.defesas.textContent = String(estado.defesas);
  if (els.cobrancas) els.cobrancas.textContent = `${estado.cobrancas}/5`;
}

function criarParticula(x, y, cor) {
  const ang = realAleatorio(0, Math.PI * 2);
  const vel = realAleatorio(50, 260);
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(ang) * vel,
    vy: Math.sin(ang) * vel - 40,
    grav: realAleatorio(160, 340),
    vida: realAleatorio(0.5, 1.05),
    idade: 0,
    cor,
    tamanho: realAleatorio(4, 9),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-8, 8),
  });
}

function confete(x, y) {
  const cores = ['#38bdf8', '#facc15', '#22c55e', '#f472b6', '#c084fc', '#ffffff'];
  for (let i = 0; i < 34; i += 1) criarParticula(x, y, escolher(cores));
}

function iniciarJogo() {
  initAudio();
  carregarExtras();
  estado.rodando = true;
  estado.acabou = false;
  estado.gols = 0;
  estado.defesas = 0;
  estado.cobrancas = 0;
  estado.fase = 'mira';
  estado.tempoFase = 0;
  estado.chute = null;
  estado.banner = '';
  estado.bannerT = 0;
  estado.corBanner = '#facc15';
  estado.particulas = [];
  estado.mira.x = 480;
  estado.mira.y = 220;
  atualizarHUD();
}

function prepararProximaCobranca() {
  estado.fase = 'mira';
  estado.tempoFase = 0;
  estado.chute = null;
  estado.mira.x = 480;
  estado.mira.y = 220;
}

function finalizarJogo() {
  estado.rodando = false;
  estado.acabou = true;
  estado.fase = 'fim';
  estado.bannerT = 0;
  somFim();
  atualizarHUD();
}

function escolherDiveGoleiro(alvoX) {
  const zona = alvoX < 390 ? -1 : alvoX > 570 ? 1 : 0;
  const r = Math.random();
  let dir;
  if (zona === -1) dir = r < 0.48 ? -1 : r < 0.76 ? 0 : 1;
  else if (zona === 1) dir = r < 0.48 ? 1 : r < 0.76 ? 0 : -1;
  else dir = r < 0.34 ? -1 : r < 0.68 ? 0 : 1;

  if (Math.random() < 0.1) {
    if (dir === 0) dir = escolher([-1, 1]);
    else dir = -dir;
  }
  return dir;
}

function chutar() {
  if (!estado.rodando || estado.fase !== 'mira') return;
  clampMira();
  const alvoX = estado.mira.x;
  const alvoY = estado.mira.y;
  const dir = escolherDiveGoleiro(alvoX);
  const ponto = GOLEIRO_DIVES[dir];
  const distancia = Math.hypot(alvoX - ponto.x, alvoY - ponto.y);
  const salvo = distancia <= 128;

  estado.chute = {
    alvoX,
    alvoY,
    dir,
    ponto,
    salvo,
    tempo: 0,
    duracao: 0.52,
  };
  estado.fase = 'chute';
  estado.tempoFase = 0;
  estado.banner = '';
  estado.bannerT = 0;
  somChute();
}

function resolverChute() {
  const c = estado.chute;
  if (!c) return;
  estado.cobrancas += 1;
  estado.fase = 'resultado';
  estado.tempoFase = 1.9;
  estado.bannerT = 1.8;

  if (c.salvo) {
    estado.defesas += 1;
    estado.banner = 'DEFENDEU!';
    estado.corBanner = '#fb923c';
    for (let i = 0; i < 8; i += 1) {
      criarParticula(c.alvoX, c.alvoY, '#f8fafc');
    }
    somDefesa();
  } else {
    estado.gols += 1;
    estado.banner = 'GOOOL!';
    estado.corBanner = '#facc15';
    confete(c.alvoX, c.alvoY);
    somGol();
  }
  atualizarHUD();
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
  estado.bannerT = Math.max(0, estado.bannerT - dt);
}

function atualizar(dt) {
  estado.tempo += dt;
  atualizarEfeitos(dt);
  if (!estado.rodando) return;

  if (estado.fase === 'mira') {
    let mx = 0;
    let my = 0;
    if (entrada.pressionada('ArrowLeft') || entrada.pressionada('KeyA')) mx -= 1;
    if (entrada.pressionada('ArrowRight') || entrada.pressionada('KeyD')) mx += 1;
    if (entrada.pressionada('ArrowUp') || entrada.pressionada('KeyW')) my -= 1;
    if (entrada.pressionada('ArrowDown') || entrada.pressionada('KeyS')) my += 1;
    mx += comandos.miraX;
    my += comandos.miraY;
    const forcaMira = Math.hypot(mx, my);
    if (forcaMira > 0.15) {
      estado.mira.x += (mx / forcaMira) * 380 * dt * Math.min(1, forcaMira);
      estado.mira.y += (my / forcaMira) * 380 * dt * Math.min(1, forcaMira);
      clampMira();
    }

  } else if (estado.fase === 'chute') {
    if (estado.chute) {
      estado.chute.tempo += dt;
      if (estado.chute.tempo >= estado.chute.duracao) {
        estado.chute.tempo = estado.chute.duracao;
        resolverChute();
      }
    }
  } else if (estado.fase === 'resultado') {
    estado.tempoFase -= dt;
    if (estado.tempoFase <= 0) {
      if (estado.gols >= 3 || estado.defesas >= 3 || estado.cobrancas >= 5) {
        finalizarJogo();
      } else {
        prepararProximaCobranca();
      }
    }
  }
}

function desenharEstadio(ctx, tempo) {
  const ceu = ctx.createLinearGradient(0, 0, 0, 360);
  ceu.addColorStop(0, '#060d1f');
  ceu.addColorStop(1, '#0f2444');
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  // Refletores
  for (const lado of [-1, 1]) {
    const lx = 480 + lado * 360;
    const brilho = ctx.createRadialGradient(lx, 20, 10, lx, 20, 190);
    brilho.addColorStop(0, 'rgba(226,232,240,0.38)');
    brilho.addColorStop(1, 'rgba(226,232,240,0)');
    ctx.fillStyle = brilho;
    ctx.beginPath();
    ctx.arc(lx, 20, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(lx - 34, 8, 68, 10);
  }

  // Arquibancada / torcida
  const coresTorcida = ['#f8fafc', '#facc15', '#38bdf8', '#f87171', '#a3e635', '#c084fc'];
  for (let i = 0; i < 190; i += 1) {
    const x = (i * 67 + (i % 5) * 13) % LARGURA;
    const y = 34 + (i * 37) % 76;
    ctx.fillStyle = coresTorcida[i % coresTorcida.length];
    ctx.globalAlpha = 0.48 + (i % 3) * 0.12;
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Faixa da arquibancada
  ctx.fillStyle = 'rgba(2,6,23,0.45)';
  ctx.fillRect(0, 100, LARGURA, 20);

  // Campo
  const campo = ctx.createLinearGradient(0, 320, 0, ALTURA);
  campo.addColorStop(0, '#15803d');
  campo.addColorStop(1, '#052e16');
  ctx.fillStyle = campo;
  ctx.fillRect(0, 320, LARGURA, ALTURA - 320);

  // Listras em perspectiva
  const faixas = 10;
  for (let i = 0; i < faixas; i += 1) {
    const xTopo = (LARGURA / faixas) * i;
    const larTopo = LARGURA / faixas;
    const xBase = (LARGURA / faixas) * i - (i - 4.5) * 16;
    const larBase = LARGURA / faixas + 32;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.07)';
    ctx.beginPath();
    ctx.moveTo(xTopo, 320);
    ctx.lineTo(xTopo + larTopo, 320);
    ctx.lineTo(xBase + larBase, ALTURA);
    ctx.lineTo(xBase, ALTURA);
    ctx.closePath();
    ctx.fill();
  }

  // Linhas do campo em perspectiva
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 330, LARGURA - 36, ALTURA - 345);
  ctx.beginPath();
  ctx.moveTo(480, 320);
  ctx.lineTo(480, ALTURA);
  ctx.stroke();

  // Grande área
  ctx.beginPath();
  ctx.moveTo(160, 320);
  ctx.lineTo(800, 320);
  ctx.lineTo(900, 510);
  ctx.lineTo(60, 510);
  ctx.closePath();
  ctx.stroke();

  // Marca do pênalti
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(BOLA_INICIO.x, BOLA_INICIO.y + 18, 8, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gol e rede
  ctx.save();
  const rede = ctx.createLinearGradient(0, GOL.y, 0, GOL.y + GOL.h);
  rede.addColorStop(0, 'rgba(2,6,23,0.78)');
  rede.addColorStop(1, 'rgba(15,23,42,0.45)');
  ctx.fillStyle = rede;
  ctx.fillRect(GOL.x, GOL.y, GOL.w, GOL.h);

  ctx.strokeStyle = 'rgba(226,232,240,0.28)';
  ctx.lineWidth = 1;
  for (let x = GOL.x + 20; x < GOL.x + GOL.w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, GOL.y);
    ctx.lineTo(x, GOL.y + GOL.h);
    ctx.stroke();
  }
  for (let y = GOL.y + 18; y < GOL.y + GOL.h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(GOL.x, y);
    ctx.lineTo(GOL.x + GOL.w, y);
    ctx.stroke();
  }

  // Traves
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(GOL.x, GOL.y + GOL.h);
  ctx.lineTo(GOL.x, GOL.y);
  ctx.lineTo(GOL.x + GOL.w, GOL.y);
  ctx.lineTo(GOL.x + GOL.w, GOL.y + GOL.h);
  ctx.stroke();
  ctx.restore();
}

function desenharGoleiro(ctx, tempo) {
  let x = GOLEIRO_CASA.x;
  let y = GOLEIRO_CASA.y;
  let rot = 0;
  let esticado = 0;
  let caindo = false;

  if (estado.rodando && estado.fase === 'mira') {
    x += Math.sin(tempo * 2.4) * 12;
  } else if (estado.chute && (estado.fase === 'chute' || estado.fase === 'resultado')) {
    const progresso = estado.fase === 'chute'
      ? limitar(estado.chute.tempo / estado.chute.duracao, 0, 1)
      : 1;
    const suave = 1 - Math.pow(1 - progresso, 2);
    const alvo = estado.chute.ponto;
    x = GOLEIRO_CASA.x + (alvo.x - GOLEIRO_CASA.x) * suave;
    y = GOLEIRO_CASA.y + (alvo.y - GOLEIRO_CASA.y) * suave;
    rot = estado.chute.dir * suave * 0.85;
    esticado = suave;
    caindo = estado.chute.dir !== 0;
  }

  ctx.save();
  ctx.translate(x, y);

  // Sombra
  ctx.save();
  ctx.rotate(0);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 62, caindo ? 42 : 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(rot);
  ctx.translate(0, -esticado * 12);

  // Pernas
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * 9, 28);
    ctx.lineTo(lado * (12 + lado * esticado * 8), 58);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(lado * (12 + lado * esticado * 8), 61, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shorts
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, 32, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Camisa de goleiro
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.ellipse(0, 2, 25, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(-8, -8, 10, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Braços e luvas
  for (const lado of [-1, 1]) {
    const ombroX = lado * 22;
    const ombroY = -10;
    const maoX = caindo
      ? lado * (32 + esticado * 18)
      : lado * 40;
    const maoY = caindo
      ? -26 - lado * esticado * 20
      : -16 + Math.sin(tempo * 3 + lado) * 4;

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ombroX, ombroY);
    ctx.lineTo(maoX, maoY);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(maoX, maoY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(maoX - 3, maoY - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pescoço / cabeça
  ctx.fillStyle = '#f2c6a0';
  ctx.fillRect(-5, -39, 12, 12);
  ctx.beginPath();
  ctx.arc(1, -50, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2416';
  ctx.beginPath();
  ctx.arc(0, -53, 17, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  // Olhos e boca
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-5, -50, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(7, -50, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1, -44, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function desenharBola(ctx, tempo) {
  let x = BOLA_INICIO.x;
  let y = BOLA_INICIO.y;
  let raio = 16;
  let rot = tempo * 0.7;

  if (estado.chute && (estado.fase === 'chute' || estado.fase === 'resultado')) {
    const progresso = estado.fase === 'chute'
      ? limitar(estado.chute.tempo / estado.chute.duracao, 0, 1)
      : 1;
    const suave = progresso * progresso * (3 - 2 * progresso);
    x = BOLA_INICIO.x + (estado.chute.alvoX - BOLA_INICIO.x) * suave;
    y = BOLA_INICIO.y + (estado.chute.alvoY - BOLA_INICIO.y) * suave;
    raio = 16 - suave * 7;
    rot += progresso * 18;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(4, raio * 0.75, raio, raio * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  if (bolaDourada) {
    const brilho = ctx.createRadialGradient(
      -raio * 0.35,
      -raio * 0.35,
      1,
      0,
      0,
      raio * 1.15,
    );
    brilho.addColorStop(0, '#fffbe6');
    brilho.addColorStop(0.4, '#fde047');
    brilho.addColorStop(0.8, '#eab308');
    brilho.addColorStop(1, '#a16207');
    ctx.fillStyle = brilho;
    ctx.strokeStyle = '#78350f';
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
  }
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bolaDourada ? '#78350f' : '#111827';
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const px = Math.cos(a) * raio * 0.35;
    const py = Math.sin(a) * raio * 0.35;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * raio * 0.72, Math.sin(a) * raio * 0.72, raio * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bolaDourada) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-raio * 0.32, -raio * 0.38, raio * 0.24, raio * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function desenharMira(ctx, tempo) {
  if (!estado.rodando || estado.fase !== 'mira') return;
  const pulso = 1 + Math.sin(tempo * 7) * 0.12;
  ctx.save();
  ctx.translate(estado.mira.x, estado.mira.y);
  ctx.strokeStyle = '#fef08a';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * pulso, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * 21, 0);
    ctx.lineTo(lado * 31, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, lado * 21);
    ctx.lineTo(0, lado * 31);
    ctx.stroke();
  }
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharEfeitos(ctx) {
  for (const p of estado.particulas) {
    const alfa = 1 - p.idade / p.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alfa);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.cor;
    ctx.fillRect(-p.tamanho / 2, -p.tamanho / 2, p.tamanho, p.tamanho);
    ctx.restore();
  }
}

function desenharOverlay(ctx, titulo, linhas, corTitulo = '#facc15') {
  ctx.fillStyle = 'rgba(3, 7, 20, 0.86)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  ctx.textAlign = 'center';
  ctx.fillStyle = corTitulo;
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText(titulo, LARGURA / 2, ALTURA / 2 - 58);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, LARGURA / 2, ALTURA / 2 - 2 + i * 31);
  });
}

function desenhar(ctx, _delta, tempo) {
  desenharEstadio(ctx, tempo);
  desenharGoleiro(ctx, tempo);
  desenharBola(ctx, tempo);
  desenharMira(ctx, tempo);
  desenharEfeitos(ctx);

  if (estado.rodando && estado.bannerT > 0 && estado.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, estado.bannerT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.fillStyle = estado.corBanner;
    ctx.strokeText(estado.banner, LARGURA / 2, 205);
    ctx.fillText(estado.banner, LARGURA / 2, 205);
    ctx.restore();
  }

  const vinheta = ctx.createRadialGradient(
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.35,
    LARGURA / 2,
    ALTURA / 2,
    ALTURA * 0.85,
  );
  vinheta.addColorStop(0, 'rgba(0,0,0,0)');
  vinheta.addColorStop(1, 'rgba(2,6,23,0.34)');
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'PÊNALTIS DECISIVOS', [
      'Melhor de 5: marque 3 gols antes do goleiro defender 3!',
      'Mire com mouse/dedo ou setas e clique/toque, Espaço ou ⚽ para chutar',
      'Clique/toque para começar',
    ]);
  } else if (estado.acabou) {
    const venceu = estado.gols > estado.defesas;
    desenharOverlay(
      ctx,
      venceu ? 'VOCÊ VENCEU!' : 'GOLEIRO VENCEU!',
      [
        `Gols: ${estado.gols} · Defesas: ${estado.defesas}`,
        'Clique/toque para jogar de novo',
      ],
      venceu ? '#86efac' : '#fb923c',
    );
  }
}

function pontoCanvas(evento) {
  const rect = canvas.getBoundingClientRect();
  const x = ((evento.clientX - rect.left) / rect.width) * LARGURA;
  const y = ((evento.clientY - rect.top) / rect.height) * ALTURA;
  return { x, y };
}

canvas.addEventListener('pointermove', (evento) => {
  if (!estado.rodando || estado.fase !== 'mira') return;
  const pt = pontoCanvas(evento);
  estado.mira.x = pt.x;
  estado.mira.y = pt.y;
  clampMira();
});

canvas.addEventListener('pointerdown', (evento) => {
  initAudio();
  if (!estado.rodando) {
    iniciarJogo();
    return;
  }
  if (estado.fase === 'mira') {
    const pt = pontoCanvas(evento);
    estado.mira.x = pt.x;
    estado.mira.y = pt.y;
    clampMira();
    chutar();
  }
});

function bindBotao(id, onStart) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    initAudio();
    onStart();
  };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('mousedown', start);
}

bindBotao('btn-chutar', () => {
  if (!estado.rodando) iniciarJogo();
  else chutar();
});

// Joystick para mirar dentro do gol
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
let joystickAtivo = false;
let joystickPointerId = null;

function atualizarJoystick(clientX, clientY) {
  if (!joystickBase || !joystickKnob) return;
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const raio = rect.width * 0.34;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > raio) {
    dx = (dx / dist) * raio;
    dy = (dy / dist) * raio;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  let nx = dx / raio;
  let ny = dy / raio;
  if (Math.hypot(nx, ny) < 0.12) {
    nx = 0;
    ny = 0;
  }
  comandos.miraX = nx;
  comandos.miraY = ny;
}

function soltarJoystick() {
  joystickAtivo = false;
  joystickPointerId = null;
  comandos.miraX = 0;
  comandos.miraY = 0;
  if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
}

if (joystickBase) {
  joystickBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    initAudio();
    joystickAtivo = true;
    joystickPointerId = e.pointerId;
    joystickBase.setPointerCapture?.(e.pointerId);
    atualizarJoystick(e.clientX, e.clientY);
  });
  joystickBase.addEventListener('pointermove', (e) => {
    if (!joystickAtivo || e.pointerId !== joystickPointerId) return;
    e.preventDefault();
    atualizarJoystick(e.clientX, e.clientY);
  });
  joystickBase.addEventListener('pointerup', (e) => {
    if (e.pointerId !== joystickPointerId) return;
    soltarJoystick();
  });
  joystickBase.addEventListener('pointercancel', soltarJoystick);
  joystickBase.addEventListener('lostpointercapture', soltarJoystick);
}

entrada.aoPressionar('Space', () => {
  if (!estado.rodando) iniciarJogo();
  else chutar();
});

window.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter' || evento.key === ' ') {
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

atualizarHUD();

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

motor.iniciar();
