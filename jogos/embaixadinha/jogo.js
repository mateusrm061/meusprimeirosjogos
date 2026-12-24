import {
  criarMotor,
  limitar,
  realAleatorio,
} from '../../biblioteca/index.js';

const LARGURA = 900;
const ALTURA = 600;
const CHAO_Y = ALTURA - 68;
const GRAVIDADE_BASE = 1520;
const IMPULSO_CHUTE = -720;
const RAIO_BOLA = 42;
const RECORDE_KEY = 'embaixadinha_recorde';

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  pontos: document.querySelector('#pontos'),
  recorde: document.querySelector('#recorde'),
};

const estado = {
  fase: 'inicio', // inicio | jogando | fim
  pontos: 0,
  recorde: lerRecorde(),
  tempo: 0,
  pulso: 0,
  tremor: 0,
  bola: {
    x: LARGURA / 2,
    y: ALTURA * 0.42,
    r: RAIO_BOLA,
    vx: 0,
    vy: 0,
    rot: 0,
    velRot: 0,
  },
  particulas: [],
  ondas: [],
};

let audioCtx = null;

function lerRecorde() {
  try {
    return Math.max(0, parseInt(localStorage.getItem(RECORDE_KEY), 10) || 0);
  } catch {
    return 0;
  }
}

function salvarRecorde() {
  try {
    localStorage.setItem(RECORDE_KEY, String(estado.recorde));
  } catch {
    // sem localStorage: o recorde vale só para esta sessão
  }
}

function atualizarHUD() {
  if (els.pontos) els.pontos.textContent = String(estado.pontos);
  if (els.recorde) {
    els.recorde.textContent = String(Math.max(estado.recorde, estado.pontos));
  }
}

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

function tocar(freq, duracao, tipo = 'triangle', volume = 0.08, slide = 0) {
  if (!audioCtx) return;
  try {
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freq + slide),
        t + duracao,
      );
    }
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duracao);
  } catch {
    // áudio indisponível
  }
}

function somChute() {
  tocar(210 + Math.min(140, estado.pontos * 4), 0.07, 'triangle', 0.11, 90);
}

function somFim() {
  [440, 330, 220].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'sawtooth', 0.06, -60), i * 110);
  });
}

function coordenadasCanvas(evento) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evento.clientX - rect.left) / rect.width) * LARGURA,
    y: ((evento.clientY - rect.top) / rect.height) * ALTURA,
  };
}

function clicouNaBola(x, y) {
  const b = estado.bola;
  return Math.hypot(x - b.x, y - b.y) <= b.r + 16;
}

function criarParticulas(x, y) {
  for (let i = 0; i < 10; i += 1) {
    const angulo = realAleatorio(0, Math.PI * 2);
    const velocidade = realAleatorio(70, 220);
    estado.particulas.push({
      x,
      y,
      vx: Math.cos(angulo) * velocidade,
      vy: Math.sin(angulo) * velocidade - 40,
      vida: realAleatorio(0.25, 0.5),
      vidaMax: 0.5,
      tamanho: realAleatorio(2, 4.5),
      cor: i % 2 === 0 ? '#ffffff' : '#fde047',
    });
  }
}

function aplicarChute(x, y) {
  const b = estado.bola;
  const deslocamento = limitar((x - b.x) / b.r, -1.3, 1.3);
  b.vy = IMPULSO_CHUTE;
  b.vx = limitar(
    b.vx * 0.55 + deslocamento * 250 + realAleatorio(-45, 45),
    -340,
    340,
  );
  b.velRot = b.velRot * 0.5 + deslocamento * 8;
  estado.pontos += 1;
  estado.pulso = 1;
  estado.tremor = Math.min(4, estado.tremor + 2);
  estado.ondas.push({ x: b.x, y: b.y, raio: b.r, vida: 1 });
  criarParticulas(b.x, b.y);
  somChute();
  atualizarHUD();
}

function resetarBola() {
  estado.bola.x = LARGURA / 2;
  estado.bola.y = ALTURA * 0.42;
  estado.bola.vx = 0;
  estado.bola.vy = 0;
  estado.bola.rot = 0;
  estado.bola.velRot = 0;
}

function iniciarPartida() {
  estado.fase = 'jogando';
  estado.pontos = 0;
  estado.pulso = 0;
  estado.tremor = 0;
  estado.particulas = [];
  estado.ondas = [];
  estado.bola.x = LARGURA / 2;
  estado.bola.y = ALTURA * 0.56;
  estado.bola.vx = realAleatorio(-90, 90);
  estado.bola.vy = -660;
  estado.bola.rot = 0;
  estado.bola.velRot = realAleatorio(-4, 4);
  atualizarHUD();
}

function aoClicar(x, y) {
  initAudio();
  if (estado.fase === 'fim') {
    iniciarPartida();
    return;
  }
  if (!clicouNaBola(x, y)) {
    estado.ondas.push({ x, y, raio: 4, vida: 0.5, miss: true });
    return;
  }
  if (estado.fase === 'inicio') {
    estado.fase = 'jogando';
    resetarBola();
    estado.pontos = 0;
    estado.particulas = [];
    estado.ondas = [];
    atualizarHUD();
  }
  aplicarChute(x, y);
}

canvas.addEventListener('pointerdown', (evento) => {
  evento.preventDefault();
  const { x, y } = coordenadasCanvas(evento);
  aoClicar(x, y);
}, { passive: false });

function atualizar(delta) {
  estado.tempo += delta;
  estado.pulso = Math.max(0, estado.pulso - delta * 4);
  estado.tremor = Math.max(0, estado.tremor - delta * 28);

  for (let i = estado.particulas.length - 1; i >= 0; i -= 1) {
    const p = estado.particulas[i];
    p.vy += 520 * delta;
    p.x += p.vx * delta;
    p.y += p.vy * delta;
    p.vida -= delta;
    if (p.vida <= 0) estado.particulas.splice(i, 1);
  }

  for (let i = estado.ondas.length - 1; i >= 0; i -= 1) {
    const onda = estado.ondas[i];
    onda.vida -= delta * 2.5;
    onda.raio += (onda.miss ? 28 : 75) * delta;
    if (onda.vida <= 0) estado.ondas.splice(i, 1);
  }

  const b = estado.bola;

  if (estado.fase === 'jogando') {
    const gravidade = GRAVIDADE_BASE + Math.min(900, estado.pontos * 28);
    b.vy += gravidade * delta;
    b.x += b.vx * delta;
    b.y += b.vy * delta;
    b.rot += b.velRot * delta;

    if (b.x - b.r < 0) {
      b.x = b.r;
      b.vx = Math.abs(b.vx) * 0.85 + 20;
      estado.tremor = Math.max(estado.tremor, 3);
    }
    if (b.x + b.r > LARGURA) {
      b.x = LARGURA - b.r;
      b.vx = -Math.abs(b.vx) * 0.85 - 20;
      estado.tremor = Math.max(estado.tremor, 3);
    }
    if (b.y - b.r < 0 && b.vy < 0) {
      b.y = b.r;
      b.vy = -b.vy * 0.35;
    }

    if (b.y + b.r >= CHAO_Y) {
      b.y = CHAO_Y - b.r;
      b.vx = 0;
      b.vy = 0;
      estado.fase = 'fim';
      estado.tremor = 12;
      if (estado.pontos > estado.recorde) {
        estado.recorde = estado.pontos;
        salvarRecorde();
      }
      criarParticulas(b.x, CHAO_Y);
      somFim();
      atualizarHUD();
    }
  } else if (estado.fase === 'inicio') {
    b.rot += delta * 0.8;
  }
}

function desenharBola(ctx) {
  const b = estado.bola;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.rot);

  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.clip();

  const gradiente = ctx.createRadialGradient(
    -b.r * 0.35,
    -b.r * 0.4,
    b.r * 0.1,
    0,
    0,
    b.r,
  );
  gradiente.addColorStop(0, '#ffffff');
  gradiente.addColorStop(0.7, '#e5e7eb');
  gradiente.addColorStop(1, '#9ca3af');
  ctx.fillStyle = gradiente;
  ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2);

  ctx.fillStyle = '#111827';
  const pentagono = (cx, cy, raio, giro = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = giro + (Math.PI * 2 * i) / 5;
      const px = cx + Math.cos(a) * raio;
      const py = cy + Math.sin(a) * raio;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const raioCentro = b.r * 0.3;
  const raioExterno = b.r * 0.26;
  pentagono(0, 0, raioCentro);
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
    pentagono(Math.cos(a) * b.r * 0.78, Math.sin(a) * b.r * 0.78, raioExterno, a);
  }

  ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * raioCentro, Math.sin(a) * raioCentro);
    ctx.lineTo(Math.cos(a) * b.r * 0.55, Math.sin(a) * b.r * 0.55);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.33, b.r * 0.35, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  ctx.restore();
}

function desenhar(ctx) {
  const tremorX = estado.tremor > 0
    ? realAleatorio(-estado.tremor, estado.tremor)
    : 0;
  const tremorY = estado.tremor > 0
    ? realAleatorio(-estado.tremor, estado.tremor)
    : 0;

  ctx.save();
  ctx.translate(tremorX, tremorY);

  // Fundo do estádio
  const ceu = ctx.createLinearGradient(0, 0, 0, CHAO_Y);
  ceu.addColorStop(0, '#071126');
  ceu.addColorStop(0.55, '#0f2748');
  ceu.addColorStop(1, '#123b32');
  ctx.fillStyle = ceu;
  ctx.fillRect(-20, -20, LARGURA + 40, CHAO_Y + 20);

  // Arquibancadas
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.fillRect(0, 0, LARGURA, 95);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 73) % LARGURA;
    const y = 18 + ((i * 37) % 55);
    ctx.fillRect(x, y, 4, 4);
  }

  // Gol ao fundo
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(LARGURA / 2 - 130, 128, 260, 118);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
  ctx.lineWidth = 1.5;
  for (let x = LARGURA / 2 - 108; x < LARGURA / 2 + 130; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x, 246);
    ctx.stroke();
  }
  for (let y = 146; y < 246; y += 20) {
    ctx.beginPath();
    ctx.moveTo(LARGURA / 2 - 130, y);
    ctx.lineTo(LARGURA / 2 + 130, y);
    ctx.stroke();
  }

  // Gramado
  const grama = ctx.createLinearGradient(0, CHAO_Y - 40, 0, ALTURA);
  grama.addColorStop(0, '#1b7a3e');
  grama.addColorStop(1, '#0f4d28');
  ctx.fillStyle = grama;
  ctx.fillRect(-20, CHAO_Y, LARGURA + 40, ALTURA - CHAO_Y + 20);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  for (let x = 0; x < LARGURA; x += 120) {
    if ((x / 120) % 2 === 0) {
      ctx.fillRect(x, CHAO_Y, 60, ALTURA - CHAO_Y);
    }
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, CHAO_Y);
  ctx.lineTo(LARGURA, CHAO_Y);
  ctx.stroke();

  // Sombra da bola
  const b = estado.bola;
  const alturaBola = Math.max(0, CHAO_Y - (b.y + b.r));
  const escalaSombra = limitar(1 - alturaBola / 520, 0.3, 1);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * escalaSombra})`;
  ctx.beginPath();
  ctx.ellipse(
    b.x,
    CHAO_Y + 5,
    b.r * 1.25 * escalaSombra,
    b.r * 0.36 * escalaSombra,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  // Ondas de clique
  for (const onda of estado.ondas) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, onda.vida) * 0.7;
    ctx.strokeStyle = onda.miss ? '#94a3b8' : '#fde047';
    ctx.lineWidth = onda.miss ? 2 : 4;
    ctx.beginPath();
    ctx.arc(onda.x, onda.y, onda.raio, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Pulso da bola
  if (estado.pulso > 0) {
    ctx.save();
    ctx.globalAlpha = estado.pulso * 0.6;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + (1 - estado.pulso) * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  desenharBola(ctx);

  // Partículas
  for (const p of estado.particulas) {
    ctx.save();
    ctx.globalAlpha = limitar(p.vida / p.vidaMax, 0, 1);
    ctx.fillStyle = p.cor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.tamanho, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Aviso de miss
  if (estado.fase === 'fim' && estado.pontos > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Boa! Você fez ' + estado.pontos + ' embaixadinha' + (estado.pontos === 1 ? '' : 's'), LARGURA / 2, CHAO_Y - 22);
    ctx.restore();
  }

  // Overlays
  if (estado.fase === 'inicio') {
    ctx.fillStyle = 'rgba(5, 9, 20, 0.42)';
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6ecff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('EMBAIXADINHA', LARGURA / 2, ALTURA / 2 - 50);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Clique na bola para começar!', LARGURA / 2, ALTURA / 2 + 88);
  } else if (estado.fase === 'fim') {
    ctx.fillStyle = 'rgba(5, 9, 20, 0.5)';
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    ctx.fillStyle = '#e6ecff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('FIM DE JOGO', LARGURA / 2, ALTURA / 2 - 34);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Pontos: ' + estado.pontos, LARGURA / 2, ALTURA / 2 + 14);
    ctx.fillStyle = '#c9d8ff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Clique para jogar de novo', LARGURA / 2, ALTURA / 2 + 52);
  }

  ctx.restore();
}

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

atualizarHUD();
motor.iniciar();
