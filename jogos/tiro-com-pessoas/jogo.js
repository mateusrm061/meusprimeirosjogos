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
  cooldown: 0,
  spawnT: 0.4,
  tremor: 0,
  recuo: 0,
  mira: { x: LARGURA / 2, y: ALTURA / 2 },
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
  estado.cooldown = 0.25;
  estado.spawnT = 0.35;
  estado.tremor = 0;
  estado.recuo = 0;
  estado.mira.x = LARGURA / 2;
  estado.mira.y = ALTURA / 2;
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
  const velocidade = realAleatorio(44, 82) * (0.85 + progresso * 0.55);

  estado.pessoas.push({
    x: daEsquerda ? -70 : LARGURA + 70,
    yBase,
    escala,
    dir: direcao,
    vx: direcao * velocidade,
    fase: realAleatorio(0, Math.PI * 2),
    corCamisa: escolher(CORES_CAMISA),
    corCalca: escolher(CORES_CALCA),
    corPele: escolher(CORES_PELE),
    corCabelo: escolher(CORES_CABELO),
    corTinta: null,
    atingido: false,
    idade: 0,
    pontos: Math.round(90 * escala),
  });
}

function criarParticula(x, y, cor, forca = 1) {
  const angulo = realAleatorio(0, Math.PI * 2);
  const velocidade = realAleatorio(65, 290) * forca;
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(angulo) * velocidade,
    vy: Math.sin(angulo) * velocidade - 40,
    grav: realAleatorio(320, 540),
    vida: realAleatorio(0.45, 0.9),
    idade: 0,
    cor,
    tamanho: realAleatorio(4, 9),
    tipo: escolher(['quad', 'circ', 'estrela']),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-9, 9),
  });
}

const ESCALA_ARMA_JOGADOR = 2.4;

function geometriaArmaJogador() {
  const baseX = LARGURA / 2;
  const baseY = ALTURA - 28;
  const dx = estado.mira.x - baseX;
  const dy = estado.mira.y - baseY;
  let ang = Math.atan2(dy, dx);
  const minAng = -Math.PI + 0.22;
  const maxAng = -0.22;
  if (ang > maxAng || ang < minAng) {
    ang = dx < 0 ? minAng : maxAng;
  }
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const E = ESCALA_ARMA_JOGADOR;
  return {
    baseX,
    baseY,
    ang,
    gripX: baseX + c * 8 * E - s * 14 * E,
    gripY: baseY + s * 8 * E + c * 14 * E,
    muzzleX: baseX + c * 48 * E,
    muzzleY: baseY + s * 48 * E,
  };
}

function desenharMarcadorPaintball(ctx, corDestaque, escala = 1) {
  ctx.save();
  ctx.scale(escala, escala);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0f172a';

  // Cilindro de ar
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.ellipse(-16, 0, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Corpo
  ctx.fillStyle = '#334155';
  ctx.fillRect(-4, -7, 32, 14);
  ctx.strokeRect(-4, -7, 32, 14);
  ctx.fillStyle = corDestaque;
  ctx.fillRect(3, -4, 15, 8);

  // Cano
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(28, -3, 17, 6);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(42, -4, 6, 8);

  // Reservatório de tinta
  ctx.fillStyle = corDestaque;
  ctx.beginPath();
  ctx.ellipse(8, -12, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.ellipse(5, -14, 3.5, 2, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Gatilho / cabo
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(4, 7);
  ctx.lineTo(13, 7);
  ctx.lineTo(10, 21);
  ctx.lineTo(1, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function desenharArmaJogador(ctx) {
  const geo = geometriaArmaJogador();
  const recuo = estado.recuo;
  const origemX = LARGURA / 2 + 130;
  const origemY = ALTURA + 45;
  const dirX = geo.gripX - origemX;
  const dirY = geo.gripY - origemY;

  ctx.save();
  ctx.lineCap = 'round';

  // Manga
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(origemX, origemY);
  ctx.lineTo(origemX + dirX * 0.38, origemY + dirY * 0.38);
  ctx.stroke();

  // Braço
  ctx.strokeStyle = '#f2c6a0';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(origemX + dirX * 0.28, origemY + dirY * 0.28);
  ctx.lineTo(geo.gripX, geo.gripY);
  ctx.stroke();

  // Mão
  ctx.fillStyle = '#f2c6a0';
  ctx.beginPath();
  ctx.arc(geo.gripX, geo.gripY, 15, 0, Math.PI * 2);
  ctx.fill();

  // Arma
  ctx.translate(
    geo.baseX - Math.cos(geo.ang) * recuo * 8,
    geo.baseY - Math.sin(geo.ang) * recuo * 8,
  );
  ctx.rotate(geo.ang);
  desenharMarcadorPaintball(ctx, '#fb923c', ESCALA_ARMA_JOGADOR);

  if (recuo > 0) {
    ctx.globalAlpha = recuo;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(
      50 * ESCALA_ARMA_JOGADOR + recuo * 12,
      0,
      8 + recuo * 14,
      0,
      Math.PI * 2,
    );
    ctx.fill();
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

  const { x: mx, y: my } = estado.mira;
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
    x2: alvo ? alvo.x : mx,
    y2: alvo ? alvo.yBase - 68 * alvo.escala : my,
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
      texto: `+${ganho}`,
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
}

function atualizar(dt) {
  atualizarEfeitos(dt);
  estado.tremor = Math.max(0, estado.tremor - dt * 3);
  estado.recuo = Math.max(0, estado.recuo - dt * 5);

  if (!estado.rodando) return;

  estado.tempo = Math.max(0, estado.tempo - dt);
  estado.cooldown = Math.max(0, estado.cooldown - dt);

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
    if (pessoa.x < -110 || pessoa.x > LARGURA + 110) {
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
  const ceu = ctx.createLinearGradient(0, 0, 0, 430);
  ceu.addColorStop(0, '#38bdf8');
  ceu.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, LARGURA, 430);

  // Sol
  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.beginPath();
  ctx.arc(820, 105, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(820, 105, 46, 0, Math.PI * 2);
  ctx.fill();

  // Nuvens
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 230 - tempo * 8) % (LARGURA + 260)) - 130;
    const cy = 76 + (i % 3) * 48;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 10, 30, 0, Math.PI * 2);
    ctx.arc(cx + 58, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Morros ao fundo
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(180, 320, 360, 430);
  ctx.quadraticCurveTo(590, 310, 780, 430);
  ctx.quadraticCurveTo(890, 360, 960, 430);
  ctx.closePath();
  ctx.fill();

  // Gramado
  const grama = ctx.createLinearGradient(0, 420, 0, ALTURA);
  grama.addColorStop(0, '#4ade80');
  grama.addColorStop(1, '#15803d');
  ctx.fillStyle = grama;
  ctx.fillRect(0, 420, LARGURA, ALTURA - 420);

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let x = -80; x < LARGURA + 100; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 430);
    ctx.lineTo(x + 60, ALTURA);
    ctx.stroke();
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

function desenharPessoa(ctx, p) {
  const s = p.escala;
  ctx.save();
  ctx.translate(p.x, p.yBase);
  ctx.scale(s, s);

  // Sombra
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const passo = Math.sin(p.idade * (p.atingido ? 15 : 10) + p.fase);

  // Pernas
  ctx.strokeStyle = p.corCalca;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const peEsquerdoX = -9 + passo * 8;
  const peDireitoX = 9 - passo * 8;
  ctx.beginPath();
  ctx.moveTo(-9, -44);
  ctx.lineTo(peEsquerdoX, -6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -44);
  ctx.lineTo(peDireitoX, -6);
  ctx.stroke();

  // Sapatos
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(peEsquerdoX, -3, 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(peDireitoX, -3, 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo / camiseta
  ctx.fillStyle = p.corCamisa;
  ctx.beginPath();
  ctx.ellipse(0, -68, 24, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Marca de tinta quando atingido
  if (p.atingido && p.corTinta) {
    ctx.fillStyle = p.corTinta;
    ctx.beginPath();
    ctx.ellipse(-5, -72, 11, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(9, -62, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-12, -58, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Braços e arma de paintball
  if (p.atingido) {
    for (const lado of [-1, 1]) {
      const ombroX = lado * 20;
      const ombroY = -88;
      const maoX = lado * 31;
      const maoY = -130 + Math.sin(p.idade * 15 + lado) * 4;

      ctx.strokeStyle = p.corPele;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ombroX, ombroY);
      ctx.lineTo(maoX, maoY);
      ctx.stroke();

      ctx.strokeStyle = p.corCamisa;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(ombroX, ombroY);
      ctx.lineTo(
        ombroX + (maoX - ombroX) * 0.35,
        ombroY + (maoY - ombroY) * 0.35,
      );
      ctx.stroke();

      ctx.fillStyle = p.corPele;
      ctx.beginPath();
      ctx.arc(maoX, maoY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arma derrubada no chão
    ctx.save();
    ctx.translate(-p.dir * 38, -2);
    ctx.rotate(p.dir * 0.18);
    desenharMarcadorPaintball(ctx, p.corCamisa, 0.65);
    ctx.restore();
  } else {
    const bracos = [
      {
        ombroX: p.dir * 20,
        ombroY: -88,
        maoX: p.dir * 34,
        maoY: -82,
      },
      {
        ombroX: -p.dir * 20,
        ombroY: -88,
        maoX: p.dir * 7,
        maoY: -70,
      },
    ];

    for (const braco of bracos) {
      ctx.strokeStyle = p.corPele;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(braco.ombroX, braco.ombroY);
      ctx.lineTo(braco.maoX, braco.maoY);
      ctx.stroke();

      ctx.strokeStyle = p.corCamisa;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(braco.ombroX, braco.ombroY);
      ctx.lineTo(
        braco.ombroX + (braco.maoX - braco.ombroX) * 0.35,
        braco.ombroY + (braco.maoY - braco.ombroY) * 0.35,
      );
      ctx.stroke();
    }

    // Arma na mão
    ctx.save();
    ctx.translate(p.dir * 10, -80);
    if (p.dir < 0) ctx.scale(-1, 1);
    desenharMarcadorPaintball(ctx, p.corCamisa, 0.72);
    ctx.restore();

    // Mãos segurando a arma
    ctx.fillStyle = p.corPele;
    for (const braco of bracos) {
      ctx.beginPath();
      ctx.arc(braco.maoX, braco.maoY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cabeça
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(0, -115, 20, 0, Math.PI * 2);
  ctx.fill();

  // Cabelo
  ctx.fillStyle = p.corCabelo;
  ctx.beginPath();
  ctx.arc(0, -117, 20.5, Math.PI * 1.04, Math.PI * 1.96);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-13, -115, 6, 11, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Olhos
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-7, -114, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(7, -114, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Boca
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (p.atingido) {
    ctx.arc(0, -104, 4, 0, Math.PI * 2);
  } else {
    ctx.arc(0, -107, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  // Tinta no rosto quando atingido
  if (p.atingido && p.corTinta) {
    ctx.fillStyle = p.corTinta;
    ctx.beginPath();
    ctx.arc(11, -119, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function desenharPessoas(ctx) {
  const ordenadas = [...estado.pessoas].sort((a, b) => a.yBase - b.yBase);
  for (const pessoa of ordenadas) desenharPessoa(ctx, pessoa);
}

function desenharEfeitos(ctx) {
  for (const tiro of estado.tiros) {
    const progresso = tiro.idade / tiro.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.strokeStyle = tiro.cor;
    ctx.lineWidth = 4 * (1 - progresso) + 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tiro.x1, tiro.y1);
    ctx.lineTo(tiro.x2, tiro.y2);
    ctx.stroke();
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

  desenharFundo(ctx, tempo);
  desenharRespingos(ctx);
  desenharPessoas(ctx);
  desenharEfeitos(ctx);
  if (estado.rodando) {
    desenharArmaJogador(ctx);
    desenharMira(ctx);
  }
  ctx.restore();

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'TIRO COM PESSOAS', [
      'Paintball em primeira pessoa: marque os personagens com tinta!',
      'Mire com o mouse ou dedo e clique/toque para atirar',
      'Setas/WASD movem a mira · Espaço atira',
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
