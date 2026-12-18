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
const CORES = ['#38bdf8', '#facc15', '#a3e635', '#f472b6', '#c084fc', '#fb923c', '#ffffff'];

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  pontos: document.querySelector('#pontos'),
  tempo: document.querySelector('#tempo'),
  combo: document.querySelector('#combo'),
  precisao: document.querySelector('#precisao'),
  moedas: document.querySelector('#moedas'),
};

const MOEDAS_KEY = 'alexkid_moedas_acumuladas';

function lerMoedas() {
  try {
    return Math.max(0, parseInt(localStorage.getItem(MOEDAS_KEY), 10) || 0);
  } catch {
    return 0;
  }
}

function salvarMoedas() {
  try {
    localStorage.setItem(MOEDAS_KEY, String(estado.moedas));
  } catch {
    // sem localStorage: mantém apenas nesta sessão
  }
}

function somMoeda() {
  [660, 880, 1100].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.13, 'triangle', 0.08, 120), i * 90);
  });
}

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
  tocar(720, 0.06, 'square', 0.055, -380);
}

function somAcerto() {
  tocar(880, 0.09, 'triangle', 0.09, 320);
  setTimeout(() => tocar(1180, 0.08, 'triangle', 0.07, 160), 45);
}

function somErro() {
  tocar(190, 0.05, 'square', 0.035, -50);
}

function somFim() {
  [520, 440, 330, 220].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'triangle', 0.08), i * 130);
  });
}

function somCaveira() {
  [220, 170, 120, 70].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.2, 'sawtooth', 0.09, -30), i * 95);
  });
}

const estado = {
  rodando: false,
  acabou: false,
  motivoFim: null,
  pontos: 0,
  tempo: DURACAO,
  combo: 0,
  melhorCombo: 0,
  moedas: lerMoedas(),
  marcosMoeda: 0,
  disparos: 0,
  acertos: 0,
  alvos: [],
  particulas: [],
  ondas: [],
  textos: [],
  cooldown: 0,
  spawnT: 0.4,
  caveiraT: 6,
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
  if (els.moedas) els.moedas.textContent = String(estado.moedas);
}

function concederMoedasSePreciso() {
  const marcos = Math.floor(estado.pontos / 1000);
  while (estado.marcosMoeda < marcos) {
    estado.marcosMoeda += 1;
    estado.moedas += 5;
    salvarMoedas();
    estado.textos.push({
      x: LARGURA / 2,
      y: 130 + (estado.marcosMoeda - 1) * 8,
      texto: '🪙 +5 moedas!',
      cor: '#facc15',
      idade: 0,
      vida: 1.2,
    });
    somMoeda();
  }
}

function iniciarJogo() {
  estado.rodando = true;
  estado.acabou = false;
  estado.motivoFim = null;
  estado.pontos = 0;
  estado.tempo = DURACAO;
  estado.combo = 0;
  estado.melhorCombo = 0;
  estado.marcosMoeda = 0;
  estado.disparos = 0;
  estado.acertos = 0;
  estado.alvos = [];
  estado.particulas = [];
  estado.ondas = [];
  estado.textos = [];
  estado.cooldown = 0.25;
  estado.spawnT = 0.35;
  estado.caveiraT = realAleatorio(5, 8);
  estado.tremor = 0;
  estado.recuo = 0;
  estado.mira.x = LARGURA / 2;
  estado.mira.y = ALTURA / 2;
  for (let i = 0; i < 2; i += 1) spawnAlvo();
  atualizarHUD();
}

function spawnAlvo() {
  if (estado.alvos.length >= 9) return;
  const sorteio = Math.random();

  if (sorteio < 0.45) {
    const x = realAleatorio(70, LARGURA - 70);
    estado.alvos.push({
      tipo: 'balao',
      x,
      xBase: x,
      y: ALTURA + 50,
      raio: 24,
      vx: 0,
      vy: -realAleatorio(50, 78),
      fase: realAleatorio(0, Math.PI * 2),
      cor: escolher(CORES.filter((c) => c !== '#ffffff')),
      idade: 0,
      pontos: 50,
    });
  } else if (sorteio < 0.82) {
    const lado = Math.random() < 0.5 ? -1 : 1;
    const y = realAleatorio(90, ALTURA - 90);
    estado.alvos.push({
      tipo: 'drone',
      x: lado < 0 ? -50 : LARGURA + 50,
      y,
      yBase: y,
      raio: 28,
      vx: -lado * realAleatorio(85, 130),
      vy: 0,
      fase: realAleatorio(0, Math.PI * 2),
      cor: '#38bdf8',
      idade: 0,
      pontos: 100,
    });
  } else {
    const lado = Math.random() < 0.5 ? -1 : 1;
    const y = realAleatorio(100, ALTURA - 120);
    estado.alvos.push({
      tipo: 'disco',
      x: lado < 0 ? -50 : LARGURA + 50,
      y,
      raio: 22,
      vx: -lado * realAleatorio(135, 185),
      vy: realAleatorio(-45, 45),
      fase: realAleatorio(0, Math.PI * 2),
      cor: '#c084fc',
      idade: 0,
      pontos: 150,
    });
  }
}

function spawnBalaoCaveira() {
  if (estado.alvos.some((a) => a.tipo === 'balao-caveira')) return;
  const x = realAleatorio(80, LARGURA - 80);
  estado.alvos.push({
    tipo: 'balao-caveira',
    x,
    xBase: x,
    y: ALTURA + 55,
    raio: 26,
    vx: 0,
    vy: -realAleatorio(58, 84),
    fase: realAleatorio(0, Math.PI * 2),
    cor: escolher(CORES.filter((c) => c !== '#ffffff')),
    idade: 0,
    pontos: 0,
  });
}

function perderComCaveira(alvo) {
  estado.alvos.splice(estado.alvos.indexOf(alvo), 1);
  estado.rodando = false;
  estado.acabou = true;
  estado.motivoFim = 'caveira';
  estado.combo = 0;
  estado.tremor = 1;
  for (let i = 0; i < 26; i += 1) {
    criarParticula(alvo.x, alvo.y, escolher([alvo.cor, '#c084fc', '#f8fafc', '#1f2937']));
  }
  estado.ondas.push({
    x: alvo.x,
    y: alvo.y,
    raio: alvo.raio,
    maxRaio: alvo.raio + 110,
    idade: 0,
    vida: 0.5,
    cor: '#c084fc',
  });
  somCaveira();
}

function criarParticula(x, y, cor, forca = 1) {
  const angulo = realAleatorio(0, Math.PI * 2);
  const velocidade = realAleatorio(70, 320) * forca;
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(angulo) * velocidade,
    vy: Math.sin(angulo) * velocidade - 30,
    grav: realAleatorio(320, 540),
    vida: realAleatorio(0.45, 0.95),
    idade: 0,
    cor,
    tamanho: realAleatorio(4, 9),
    tipo: escolher(['quad', 'circ', 'estrela']),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-9, 9),
  });
}

function explodirAlvo(alvo) {
  for (let i = 0; i < 20; i += 1) {
    const cor = i % 3 === 0 ? alvo.cor : escolher(CORES);
    criarParticula(alvo.x, alvo.y, cor);
  }
  estado.ondas.push({
    x: alvo.x,
    y: alvo.y,
    raio: alvo.raio,
    maxRaio: alvo.raio + 72,
    idade: 0,
    vida: 0.35,
    cor: alvo.cor,
  });
}

function atirar() {
  estado.disparos += 1;
  estado.cooldown = 0.16;
  estado.recuo = 1;
  somTiro();

  let alvo = null;
  let melhorDistancia = Infinity;
  const { x: mx, y: my } = estado.mira;

  for (const candidato of estado.alvos) {
    const distancia = Math.hypot(candidato.x - mx, candidato.y - my);
    if (distancia <= candidato.raio + 6 && distancia < melhorDistancia) {
      melhorDistancia = distancia;
      alvo = candidato;
    }
  }

  if (alvo && alvo.tipo === 'balao-caveira') {
    perderComCaveira(alvo);
    return;
  }

  if (alvo) {
    estado.acertos += 1;
    estado.combo += 1;
    estado.melhorCombo = Math.max(estado.melhorCombo, estado.combo);
    const multiplicador = 1 + Math.min(4, estado.combo - 1) * 0.25;
    const ganho = Math.round(alvo.pontos * multiplicador);
    estado.pontos += ganho;
    concederMoedasSePreciso();

    estado.textos.push({
      x: alvo.x,
      y: alvo.y - 12,
      texto: `+${ganho}`,
      cor: alvo.cor,
      idade: 0,
      vida: 0.8,
    });
    if (estado.combo >= 2) {
      estado.textos.push({
        x: alvo.x,
        y: alvo.y - 40,
        texto: `COMBO x${estado.combo}`,
        cor: '#facc15',
        idade: 0,
        vida: 0.65,
      });
    }

    explodirAlvo(alvo);
    estado.alvos.splice(estado.alvos.indexOf(alvo), 1);
    estado.tremor = Math.min(1, 0.3 + estado.combo * 0.04);
    somAcerto();
  } else {
    estado.combo = 0;
    for (let i = 0; i < 4; i += 1) {
      criarParticula(mx, my, '#94a3b8', 0.35);
    }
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
    estado.spawnT = Math.max(0.3, realAleatorio(0.55, 0.88) - progresso * 0.27);
    spawnAlvo();
  }

  estado.caveiraT -= dt;
  if (estado.caveiraT <= 0) {
    estado.caveiraT = realAleatorio(7, 11);
    spawnBalaoCaveira();
  }

  for (let i = estado.alvos.length - 1; i >= 0; i -= 1) {
    const alvo = estado.alvos[i];
    alvo.idade += dt;

    if (alvo.tipo === 'balao' || alvo.tipo === 'balao-caveira') {
      alvo.y += alvo.vy * dt;
      alvo.x = alvo.xBase + Math.sin(alvo.idade * 2.2 + alvo.fase) * 26;
    } else if (alvo.tipo === 'drone') {
      alvo.x += alvo.vx * dt;
      alvo.y = alvo.yBase + Math.sin(alvo.idade * 4 + alvo.fase) * 22;
    } else {
      alvo.x += alvo.vx * dt;
      alvo.y += alvo.vy * dt;
      if (alvo.y < 70 || alvo.y > ALTURA - 70) alvo.vy *= -1;
    }

    if (
      alvo.x < -80 ||
      alvo.x > LARGURA + 80 ||
      alvo.y < -80 ||
      alvo.y > ALTURA + 90
    ) {
      estado.alvos.splice(i, 1);
    }
  }

  if (estado.tempo <= 0) {
    estado.rodando = false;
    estado.acabou = true;
    estado.motivoFim = 'tempo';
    estado.combo = 0;
    somFim();
  }

  atualizarHUD();
}

function desenharFundo(ctx, tempo) {
  const grad = ctx.createLinearGradient(0, 0, 0, ALTURA);
  grad.addColorStop(0, '#071124');
  grad.addColorStop(1, '#101b3a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= LARGURA; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ALTURA);
    ctx.stroke();
  }
  for (let y = 0; y <= ALTURA; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LARGURA, y);
    ctx.stroke();
  }

  for (let i = 0; i < 28; i += 1) {
    const x = ((i * 137 + tempo * (8 + (i % 5) * 3)) % (LARGURA + 40)) - 20;
    const y = (i * 89 + i * i * 17) % (ALTURA + 20);
    ctx.globalAlpha = 0.16 + (i % 3) * 0.06;
    ctx.fillStyle = i % 2 ? '#38bdf8' : '#c084fc';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function desenharBalao(ctx, alvo) {
  ctx.save();
  ctx.translate(alvo.x, alvo.y);
  ctx.rotate(Math.sin(alvo.idade * 2 + alvo.fase) * 0.12);

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 23);
  ctx.quadraticCurveTo(Math.sin(alvo.idade * 4 + alvo.fase) * 10, 36, 0, 50);
  ctx.stroke();

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 27, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(-7, -10, 5, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.moveTo(-5, 25);
  ctx.lineTo(5, 25);
  ctx.lineTo(0, 33);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function desenharBalaoCaveira(ctx, alvo) {
  ctx.save();
  ctx.translate(alvo.x, alvo.y);
  ctx.rotate(Math.sin(alvo.idade * 2 + alvo.fase) * 0.12);
  const pulso = 1 + Math.sin(alvo.idade * 5 + alvo.fase) * 0.04;

  ctx.fillStyle = 'rgba(192,132,252,0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, alvo.raio * 1.45 * pulso, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 25);
  ctx.quadraticCurveTo(Math.sin(alvo.idade * 4 + alvo.fase) * 10, 38, 0, 52);
  ctx.stroke();

  ctx.save();
  ctx.scale(pulso, pulso);

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(-7, -11, 5, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.moveTo(-5, 26);
  ctx.lineTo(5, 26);
  ctx.lineTo(0, 34);
  ctx.closePath();
  ctx.fill();

  // Caveira
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-7, 3, 14, 7);
  ctx.strokeRect(-7, 3, 14, 7);

  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-4.2, -5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4.2, -5, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(-2, 3);
  ctx.lineTo(2, 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.4;
  for (const x of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(x, 5);
    ctx.lineTo(x, 10);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function desenharDrone(ctx, alvo) {
  ctx.save();
  ctx.translate(alvo.x, alvo.y);
  const rotor = alvo.idade * 12 + alvo.fase;

  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  for (const lado of [-1, 1]) {
    const px = lado * 22;
    ctx.beginPath();
    ctx.moveTo(px, -13);
    ctx.lineTo(px + Math.cos(rotor + lado) * 12, -13 + Math.sin(rotor + lado) * 4);
    ctx.stroke();
  }

  ctx.fillStyle = '#23324f';
  ctx.strokeStyle = alvo.cor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.arc(0, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#facc15';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(lado * 14, 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function desenharDisco(ctx, alvo) {
  ctx.save();
  ctx.translate(alvo.x, alvo.y);
  const pulso = Math.sin(alvo.idade * 6 + alvo.fase);

  ctx.fillStyle = 'rgba(192,132,252,0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 18, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a3e635';
  ctx.beginPath();
  ctx.arc(0, -6, 12, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = alvo.cor;
  ctx.beginPath();
  ctx.ellipse(0, 2, 25, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-6, -1, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = -1; i <= 1; i += 1) {
    ctx.fillStyle = i === 0 ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(i * 13, 8, 2.5 + pulso * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function desenharAlvos(ctx) {
  for (const alvo of estado.alvos) {
    if (alvo.tipo === 'balao') desenharBalao(ctx, alvo);
    else if (alvo.tipo === 'balao-caveira') desenharBalaoCaveira(ctx, alvo);
    else if (alvo.tipo === 'drone') desenharDrone(ctx, alvo);
    else desenharDisco(ctx, alvo);
  }
}

function desenharEfeitos(ctx) {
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
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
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
    ctx.globalAlpha = estado.recuo * 0.55;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 8 + estado.recuo * 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = '#e2f5ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15 + pulso, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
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

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharOverlay(ctx, titulo, linhas) {
  ctx.fillStyle = 'rgba(4, 10, 26, 0.84)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(titulo, LARGURA / 2, ALTURA / 2 - 62);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, LARGURA / 2, ALTURA / 2 + 2 + i * 34);
  });
}

function desenhar(ctx, _delta, tempo) {
  ctx.save();
  if (estado.tremor > 0) {
    ctx.translate(
      (Math.random() - 0.5) * estado.tremor * 12,
      (Math.random() - 0.5) * estado.tremor * 12,
    );
  }

  desenharFundo(ctx, tempo);
  desenharAlvos(ctx);
  desenharEfeitos(ctx);
  if (estado.rodando) desenharMira(ctx);
  ctx.restore();

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'TIRO SEM SANGUE', [
      'Mire com o mouse ou dedo e clique/toque para atirar',
      'Setas/WASD movem a mira · Espaço atira',
      'Clique/toque para começar',
    ]);
  } else if (estado.acabou) {
    const precisao = estado.disparos > 0
      ? Math.round((estado.acertos / estado.disparos) * 100)
      : 100;
    if (estado.motivoFim === 'caveira') {
      desenharOverlay(ctx, '💀 PERDEU!', [
        'Você acertou o balão com caveira!',
        `Pontos: ${estado.pontos}`,
        `Moedas: ${estado.moedas}`,
        'Clique/toque para jogar de novo',
      ]);
    } else {
      desenharOverlay(ctx, 'FIM DE JOGO', [
        `Pontos: ${estado.pontos}`,
        `Precisão: ${precisao}% · Melhor combo: x${Math.max(1, estado.melhorCombo)}`,
        `Moedas: ${estado.moedas}`,
        'Clique/toque para jogar de novo',
      ]);
    }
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
