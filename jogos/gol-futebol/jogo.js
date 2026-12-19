import {
  criarMotor,
  criarEntrada,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 960;
const ALTURA = 600;
const DURACAO = 90;
const RAIO_BOLA = 10;
const RAIO_JOGADOR = 16;
const CAMPO = { x: 36, y: 36, w: 888, h: 528 };
const GOL_TOPO = 232;
const GOL_BASE = 368;
const GOL_PROF = 28;

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  nos: document.querySelector('#placarNos'),
  eles: document.querySelector('#placarEles'),
  tempo: document.querySelector('#tempo'),
};

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });
const comandos = { joystickX: 0, joystickY: 0 };
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

let audioCtx = null;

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

function somChute() {
  tocar(150, 0.08, 'triangle', 0.12, -60);
}
function somGol() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'triangle', 0.09), i * 100);
  });
}
function somFim() {
  [660, 660, 520].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.2, 'square', 0.07), i * 180);
  });
}

const estado = {
  rodando: false,
  acabou: false,
  tempo: DURACAO,
  pontos: [0, 0],
  comemorando: 0,
  ultimoGol: null,
  jogadores: [],
  jogadorHumano: null,
  bola: null,
  particulas: [],
  textos: [],
  banner: '',
  bannerT: 0,
  corBanner: '#facc15',
  bolaParadaT: 0,
  bolaAncoraX: 0,
  bolaAncoraY: 0,
};

function atualizarHUD() {
  if (els.nos) els.nos.textContent = String(estado.pontos[0]);
  if (els.eles) els.eles.textContent = String(estado.pontos[1]);
  if (els.tempo) els.tempo.textContent = String(Math.max(0, Math.ceil(estado.tempo)));
}

function criarJogadores() {
  const base = [
    { time: 0, papel: 'goleiro', x: 74, y: 300, cor: '#2563eb', numero: 1 },
    { time: 0, papel: 'linha', x: 250, y: 170, cor: '#2563eb', numero: 7 },
    { time: 0, papel: 'jogador', x: 300, y: 300, cor: '#2563eb', numero: 10 },
    { time: 1, papel: 'goleiro', x: 886, y: 300, cor: '#dc2626', numero: 1 },
    { time: 1, papel: 'linha', x: 710, y: 430, cor: '#dc2626', numero: 9 },
    { time: 1, papel: 'linha', x: 660, y: 300, cor: '#dc2626', numero: 11 },
  ];

  return base.map((p, i) => ({
    ...p,
    raio: RAIO_JOGADOR,
    vx: 0,
    vy: 0,
    dirX: p.time === 0 ? 1 : -1,
    dirY: 0,
    dirAngulo: p.time === 0 ? 0 : Math.PI,
    cdChute: 0,
    querChutar: false,
    passo: i,
    corPele: escolher(['#f2c6a0', '#d99a6c', '#b8734b', '#8d5524']),
    corCabelo: escolher(['#111827', '#3b2416', '#a16207']),
  }));
}

function criarBola() {
  return {
    x: CAMPO.x + CAMPO.w / 2,
    y: CAMPO.y + CAMPO.h / 2,
    vx: 0,
    vy: 0,
    raio: RAIO_BOLA,
    rot: 0,
  };
}

function resetarKickoff() {
  estado.jogadores = criarJogadores();
  estado.jogadorHumano = estado.jogadores.find((j) => j.papel === 'jogador');
  estado.bola = criarBola();
  estado.comemorando = 0;
  estado.bolaParadaT = 0;
  estado.bolaAncoraX = estado.bola.x;
  estado.bolaAncoraY = estado.bola.y;
}

function iniciarJogo() {
  initAudio();
  estado.rodando = true;
  estado.acabou = false;
  estado.tempo = DURACAO;
  estado.pontos = [0, 0];
  estado.particulas = [];
  estado.textos = [];
  estado.banner = '';
  estado.bannerT = 0;
  estado.corBanner = '#facc15';
  estado.bolaParadaT = 0;
  estado.bolaAncoraX = 0;
  estado.bolaAncoraY = 0;
  estado.ultimoGol = null;
  resetarKickoff();
  estado.bolaAncoraX = estado.bola.x;
  estado.bolaAncoraY = estado.bola.y;
  estado.banner = 'APITOU!';
  estado.bannerT = 1.2;
  estado.corBanner = '#facc15';
  atualizarHUD();
}

function finalizarJogo() {
  estado.rodando = false;
  estado.acabou = true;
  estado.comemorando = 0;
  estado.bannerT = 0;
  somFim();
  atualizarHUD();
}

function criarParticula(x, y, cor) {
  const ang = realAleatorio(0, Math.PI * 2);
  const vel = realAleatorio(60, 280);
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(ang) * vel,
    vy: Math.sin(ang) * vel - 40,
    grav: realAleatorio(180, 360),
    vida: realAleatorio(0.5, 1.1),
    idade: 0,
    cor,
    tamanho: realAleatorio(4, 9),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-8, 8),
  });
}

function confete(x, y) {
  const cores = ['#38bdf8', '#facc15', '#22c55e', '#f472b6', '#c084fc', '#ffffff'];
  for (let i = 0; i < 34; i += 1) {
    criarParticula(x, y, escolher(cores));
  }
}

function limitarJogador(p) {
  p.x = limitar(p.x, CAMPO.x + p.raio, CAMPO.x + CAMPO.w - p.raio);
  p.y = limitar(p.y, CAMPO.y + p.raio, CAMPO.y + CAMPO.h - p.raio);
}

function separarJogadores() {
  for (let i = 0; i < estado.jogadores.length; i += 1) {
    const a = estado.jogadores[i];
    for (let j = i + 1; j < estado.jogadores.length; j += 1) {
      const b = estado.jogadores[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const minimo = a.raio + b.raio;
      if (d < minimo) {
        const empurra = (minimo - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * empurra;
        a.y -= ny * empurra;
        b.x += nx * empurra;
        b.y += ny * empurra;
      }
    }
  }
}

function atualizarHumano(dt) {
  const p = estado.jogadorHumano;
  if (!p) return;
  p.cdChute = Math.max(0, p.cdChute - dt);

  let mx = 0;
  let my = 0;
  if (entrada.pressionada('KeyA') || entrada.pressionada('ArrowLeft')) mx -= 1;
  if (entrada.pressionada('KeyD') || entrada.pressionada('ArrowRight')) mx += 1;
  if (entrada.pressionada('KeyW') || entrada.pressionada('ArrowUp')) my -= 1;
  if (entrada.pressionada('KeyS') || entrada.pressionada('ArrowDown')) my += 1;
  mx += comandos.joystickX;
  my += comandos.joystickY;

  const vel = 178;
  const forca = Math.hypot(mx, my);
  if (forca > 0.18) {
    mx /= forca;
    my /= forca;
    p.vx = mx * vel;
    p.vy = my * vel;
    p.dirX = mx;
    p.dirY = my;
    p.dirAngulo = Math.atan2(my, mx);
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  limitarJogador(p);
}

function escolherChuteIA(p) {
  const alvoGolX = p.time === 0 ? CAMPO.x + CAMPO.w - 30 : CAMPO.x + 30;
  const alvoGolY = 300 + realAleatorio(-45, 45);
  const ang = Math.atan2(alvoGolY - p.y, alvoGolX - p.x) + realAleatorio(-0.14, 0.14);
  return { ang, forca: p.papel === 'goleiro' ? 450 : 410 };
}

function atualizarIA(p, dt) {
  p.cdChute = Math.max(0, p.cdChute - dt);
  p.querChutar = false;
  const bola = estado.bola;

  if (p.papel === 'goleiro') {
    const golX = p.time === 0 ? CAMPO.x + 46 : CAMPO.x + CAMPO.w - 46;
    const alvoY = limitar(bola.y, GOL_TOPO + 24, GOL_BASE - 24);
    const dx = golX - p.x;
    const dy = alvoY - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 3) {
      p.vx = (dx / dist) * Math.min(140, dist * 5);
      p.vy = (dy / dist) * Math.min(140, dist * 5);
      p.dirAngulo = Math.atan2(dy, dx);
    } else {
      p.vx = 0;
      p.vy = 0;
    }
    if (p.cdChute <= 0 && Math.hypot(bola.x - p.x, bola.y - p.y) < 46) {
      p.querChutar = true;
    }
  } else {
    let maisProximo = null;
    let menor = Infinity;
    for (const outro of estado.jogadores) {
      if (outro.time !== p.time || outro.papel === 'goleiro') continue;
      const d = Math.hypot(outro.x - bola.x, outro.y - bola.y);
      if (d < menor) {
        menor = d;
        maisProximo = outro;
      }
    }

    let alvoX;
    let alvoY;
    const perseguindo = p === maisProximo;
    if (perseguindo) {
      alvoX = bola.x;
      alvoY = bola.y;
    } else if (p.time === 0) {
      alvoX = limitar(bola.x - 130, CAMPO.x + 70, CAMPO.x + CAMPO.w * 0.7);
      alvoY = bola.y < 300 ? 420 : 180;
    } else {
      alvoX = limitar(bola.x + 130, CAMPO.x + CAMPO.w * 0.3, CAMPO.x + CAMPO.w - 70);
      alvoY = bola.y < 300 ? 180 : 420;
    }

    const dx = alvoX - p.x;
    const dy = alvoY - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const vel = perseguindo ? 128 : 108;
    if (dist > 7) {
      const v = Math.min(vel, dist * 5);
      p.vx = (dx / dist) * v;
      p.vy = (dy / dist) * v;
      p.dirX = dx / dist;
      p.dirY = dy / dist;
      p.dirAngulo = Math.atan2(p.dirY, p.dirX);
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    if (p.cdChute <= 0 && Math.hypot(bola.x - p.x, bola.y - p.y) < 44) {
      p.querChutar = true;
    }
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  limitarJogador(p);
}

function aplicarChute(p) {
  const bola = estado.bola;
  const { ang, forca } = escolherChuteIA(p);
  bola.vx = Math.cos(ang) * forca;
  bola.vy = Math.sin(ang) * forca;
  p.cdChute = p.papel === 'goleiro' ? 1.1 : 0.95;
  somChute();
  for (let i = 0; i < 5; i += 1) {
    criarParticula(bola.x, bola.y, '#bbf7d0');
  }
}

function trocarJogador() {
  if (!estado.rodando || estado.comemorando > 0) return;
  const azuis = estado.jogadores.filter((j) => j.time === 0 && j.papel !== 'goleiro');
  if (azuis.length < 2) return;

  const atual = estado.jogadorHumano;
  if (atual) {
    atual.vx = 0;
    atual.vy = 0;
  }
  const idx = azuis.indexOf(atual);
  const proximo = azuis[(idx + 1) % azuis.length];
  estado.jogadorHumano = proximo;
  proximo.cdChute = Math.min(proximo.cdChute, 0.1);
  somTroca();
}

function somTroca() {
  tocar(620, 0.07, 'triangle', 0.06, 140);
}

function chutarHumano() {
  if (!estado.rodando || estado.comemorando > 0) return;
  const p = estado.jogadorHumano;
  const bola = estado.bola;
  if (!p || !bola) return;
  if (!estado.rodando) return;
  if (p.cdChute > 0) return;

  const dx = bola.x - p.x;
  const dy = bola.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 62) return;

  let dirX = p.dirX;
  let dirY = p.dirY;
  if (dist > 0.01) {
    const bx = dx / dist;
    const by = dy / dist;
    if (dirX * bx + dirY * by < 0.15) {
      dirX = bx;
      dirY = by;
      p.dirX = dirX;
      p.dirY = dirY;
      p.dirAngulo = Math.atan2(dirY, dirX);
    }
  }

  const forca = 545;
  bola.vx = dirX * forca;
  bola.vy = dirY * forca;
  p.cdChute = 0.36;
  somChute();
  for (let i = 0; i < 7; i += 1) {
    criarParticula(bola.x, bola.y, '#bbf7d0');
  }
}

function atualizarBola(dt) {
  const bola = estado.bola;
  bola.x += bola.vx * dt;
  bola.y += bola.vy * dt;

  const atrito = Math.pow(0.55, dt);
  bola.vx *= atrito;
  bola.vy *= atrito;
  if (Math.abs(bola.vx) < 2.5) bola.vx = 0;
  if (Math.abs(bola.vy) < 2.5) bola.vy = 0;
  bola.rot += Math.hypot(bola.vx, bola.vy) * dt * 0.06;

  const r = bola.raio;

  // Grama: laterais (com abertura dos gols)
  if (bola.x - r < CAMPO.x) {
    if (bola.y > GOL_TOPO && bola.y < GOL_BASE) {
      bola.y = limitar(bola.y, GOL_TOPO + r, GOL_BASE - r);
      if (bola.x < CAMPO.x - 12) marcarGol(1);
    } else {
      bola.x = CAMPO.x + r;
      bola.vx = Math.abs(bola.vx) * 0.78;
    }
  } else if (bola.x + r > CAMPO.x + CAMPO.w) {
    if (bola.y > GOL_TOPO && bola.y < GOL_BASE) {
      bola.y = limitar(bola.y, GOL_TOPO + r, GOL_BASE - r);
      if (bola.x > CAMPO.x + CAMPO.w + 12) marcarGol(0);
    } else {
      bola.x = CAMPO.x + CAMPO.w - r;
      bola.vx = -Math.abs(bola.vx) * 0.78;
    }
  }

  if (bola.y - r < CAMPO.y) {
    bola.y = CAMPO.y + r;
    bola.vy = Math.abs(bola.vy) * 0.78;
  } else if (bola.y + r > CAMPO.y + CAMPO.h) {
    bola.y = CAMPO.y + CAMPO.h - r;
    bola.vy = -Math.abs(bola.vy) * 0.78;
  }

  // Dentro da rede, mantém a bola limitada
  if (bola.x < CAMPO.x) {
    bola.y = limitar(bola.y, GOL_TOPO + r, GOL_BASE - r);
    if (bola.x < CAMPO.x - GOL_PROF + r) {
      bola.x = CAMPO.x - GOL_PROF + r;
      bola.vx = Math.abs(bola.vx) * 0.3;
    }
  } else if (bola.x > CAMPO.x + CAMPO.w) {
    bola.y = limitar(bola.y, GOL_TOPO + r, GOL_BASE - r);
    if (bola.x > CAMPO.x + CAMPO.w + GOL_PROF - r) {
      bola.x = CAMPO.x + CAMPO.w + GOL_PROF - r;
      bola.vx = -Math.abs(bola.vx) * 0.3;
    }
  }
}

function colidirJogadorBola(p) {
  if (estado.comemorando > 0) return;
  const bola = estado.bola;
  const dx = bola.x - p.x;
  const dy = bola.y - p.y;
  const dist = Math.hypot(dx, dy) || 0.01;
  const minimo = p.raio + bola.raio;
  if (dist >= minimo) return;

  const nx = dx / dist;
  const ny = dy / dist;
  bola.x = p.x + nx * minimo;
  bola.y = p.y + ny * minimo;

  const velocidadeJogador = Math.hypot(p.vx, p.vy);
  const empurrao = Math.max(90, velocidadeJogador * 1.1);
  bola.vx = bola.vx * 0.3 + p.vx * 0.9 + nx * empurrao * 0.6;
  bola.vy = bola.vy * 0.3 + p.vy * 0.9 + ny * empurrao * 0.6;

  const velBola = Math.hypot(bola.vx, bola.vy);
  if (velBola > 620) {
    bola.vx = (bola.vx / velBola) * 620;
    bola.vy = (bola.vy / velBola) * 620;
  }
}

function marcarGol(time) {
  estado.pontos[time] += 1;
  estado.ultimoGol = time;
  estado.comemorando = 2.0;
  estado.banner = time === 0 ? 'GOOOL NOSSO!' : 'GOL DELES!';
  estado.bannerT = 2.0;
  estado.corBanner = time === 0 ? '#facc15' : '#f87171';
  estado.bola.vx = 0;
  estado.bola.vy = 0;
  const gx = time === 0 ? CAMPO.x + CAMPO.w : CAMPO.x;
  confete(gx, estado.bola.y);
  somGol();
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
  for (let i = estado.textos.length - 1; i >= 0; i -= 1) {
    const t = estado.textos[i];
    t.idade += dt;
    if (t.idade >= t.vida) estado.textos.splice(i, 1);
  }
  estado.bannerT = Math.max(0, estado.bannerT - dt);
}

function atualizar(dt) {
  atualizarEfeitos(dt);

  if (!estado.rodando) return;

  if (estado.comemorando > 0) {
    estado.comemorando = Math.max(0, estado.comemorando - dt);
    if (estado.comemorando <= 0) {
      if (estado.tempo <= 0) finalizarJogo();
      else resetarKickoff();
    }
    return;
  }

  estado.tempo = Math.max(0, estado.tempo - dt);
  if (estado.tempo <= 0) {
    finalizarJogo();
    return;
  }

  const humano = estado.jogadorHumano;
  if (humano) atualizarHumano(dt);

  for (const p of estado.jogadores) {
    if (p === humano) continue;
    atualizarIA(p, dt);
  }

  separarJogadores();
  for (const p of estado.jogadores) limitarJogador(p);

  atualizarBola(dt);
  if (estado.comemorando > 0) {
    atualizarHUD();
    return;
  }

  for (const p of estado.jogadores) colidirJogadorBola(p);

  for (const p of estado.jogadores) {
    if (p === humano || !p.querChutar) continue;
    if (Math.hypot(estado.bola.x - p.x, estado.bola.y - p.y) < 50) {
      aplicarChute(p);
    }
  }

  // Análise de posição: se a bola ficar travada no mesmo lugar por mais de 2,5s,
  // mesmo que os jogadores estejam empurrando, ela volta para o meio.
  const bola = estado.bola;
  const deslocamento = Math.hypot(
    bola.x - estado.bolaAncoraX,
    bola.y - estado.bolaAncoraY,
  );
  if (deslocamento > 32) {
    estado.bolaAncoraX = bola.x;
    estado.bolaAncoraY = bola.y;
    estado.bolaParadaT = 0;
  } else {
    estado.bolaParadaT += dt;
  }

  if (estado.bolaParadaT > 2.5) {
    estado.bolaParadaT = 0;
    const centroX = CAMPO.x + CAMPO.w / 2;
    const centroY = CAMPO.y + CAMPO.h / 2;
    if (Math.hypot(bola.x - centroX, bola.y - centroY) > 24) {
      bola.x = centroX;
      bola.y = centroY;
      bola.vx = 0;
      bola.vy = 0;
      estado.bolaAncoraX = centroX;
      estado.bolaAncoraY = centroY;
      estado.banner = 'BOLA NO MEIO!';
      estado.bannerT = 1.1;
      estado.corBanner = '#e2e8f0';
      for (let i = 0; i < 8; i += 1) {
        criarParticula(bola.x, bola.y, '#f8fafc');
      }
      tocar(520, 0.12, 'triangle', 0.06, -120);
    }
  }

  atualizarHUD();
}

function desenharEstadio(ctx) {
  ctx.fillStyle = '#07130f';
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  // Arquibancada
  ctx.fillStyle = '#0f1f2e';
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  const coresTorcida = ['#f8fafc', '#facc15', '#38bdf8', '#f87171', '#a3e635'];
  for (let i = 0; i < 140; i += 1) {
    const x = (i * 73) % LARGURA;
    const y = i % 2 === 0 ? 8 + (i * 13) % 18 : ALTURA - 26 + (i * 7) % 18;
    ctx.fillStyle = coresTorcida[i % coresTorcida.length];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Gramado com listras
  ctx.save();
  ctx.beginPath();
  ctx.rect(CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);
  ctx.clip();
  const grama = ctx.createLinearGradient(0, CAMPO.y, 0, CAMPO.y + CAMPO.h);
  grama.addColorStop(0, '#15803d');
  grama.addColorStop(1, '#166534');
  ctx.fillStyle = grama;
  ctx.fillRect(CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);

  const faixas = 10;
  const larguraFaixa = CAMPO.w / faixas;
  for (let i = 0; i < faixas; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(CAMPO.x + i * larguraFaixa, CAMPO.y, larguraFaixa, CAMPO.h);
  }
  ctx.restore();

  // Linhas do campo
  const cx = CAMPO.x + CAMPO.w / 2;
  const cy = CAMPO.y + CAMPO.h / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 3;
  ctx.strokeRect(CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);
  ctx.beginPath();
  ctx.moveTo(cx, CAMPO.y);
  ctx.lineTo(cx, CAMPO.y + CAMPO.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fill();

  // Áreas e pequenas áreas
  const areaW = 128;
  const areaH = 260;
  const pequenaW = 52;
  const pequenaH = 130;
  ctx.strokeRect(CAMPO.x, cy - areaH / 2, areaW, areaH);
  ctx.strokeRect(CAMPO.x + CAMPO.w - areaW, cy - areaH / 2, areaW, areaH);
  ctx.strokeRect(CAMPO.x, cy - pequenaH / 2, pequenaW, pequenaH);
  ctx.strokeRect(CAMPO.x + CAMPO.w - pequenaW, cy - pequenaH / 2, pequenaW, pequenaH);

  // Marcas dos pênaltis
  ctx.beginPath();
  ctx.arc(CAMPO.x + 88, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CAMPO.x + CAMPO.w - 88, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Escanteios
  for (const [x, y, a] of [
    [CAMPO.x, CAMPO.y, 0],
    [CAMPO.x + CAMPO.w, CAMPO.y, Math.PI / 2],
    [CAMPO.x + CAMPO.w, CAMPO.y + CAMPO.h, Math.PI],
    [CAMPO.x, CAMPO.y + CAMPO.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 12, a, a + Math.PI / 2);
    ctx.stroke();
  }

  // Gols e redes
  function desenharGol(lado) {
    const x = lado === 0 ? CAMPO.x - GOL_PROF : CAMPO.x + CAMPO.w;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(x, GOL_TOPO, GOL_PROF, GOL_BASE - GOL_TOPO);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const lx = x + (GOL_PROF / 4) * i;
      ctx.beginPath();
      ctx.moveTo(lx, GOL_TOPO);
      ctx.lineTo(lx, GOL_BASE);
      ctx.stroke();
    }
    for (let y = GOL_TOPO; y <= GOL_BASE; y += 14) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + GOL_PROF, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, GOL_TOPO, GOL_PROF, GOL_BASE - GOL_TOPO);
    ctx.restore();
  }
  desenharGol(0);
  desenharGol(1);

  // Postes
  ctx.fillStyle = '#ffffff';
  for (const px of [CAMPO.x, CAMPO.x + CAMPO.w]) {
    for (const py of [GOL_TOPO, GOL_BASE]) {
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function desenharJogador(ctx, p, tempo) {
  ctx.save();
  ctx.translate(p.x, p.y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 7, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const ehHumano = p === estado.jogadorHumano;
  if (ehHumano) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Pés
  const passo = Math.sin((p.passo + tempo) * 9) * 3;
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(-5 + passo, 12, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5 - passo, 12, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo / camisa
  ctx.fillStyle = p.cor;
  ctx.beginPath();
  ctx.arc(0, -1, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.ellipse(-5, -6, 7, 4.5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Braços
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(-16, -2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16, -2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça / cabelo
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(1, -4, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.corCabelo;
  ctx.beginPath();
  ctx.arc(-1, -5, 8.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();

  // Indicador de direção
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(1 + p.dirX * 19, -4 + p.dirY * 19, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function desenharBola(ctx) {
  const b = estado.bola;
  if (!b) return;
  ctx.save();
  ctx.translate(b.x, b.y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 5, b.raio, b.raio * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(b.rot);
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, b.raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const px = Math.cos(a) * 3.6;
    const py = Math.sin(a) * 3.6;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 7.4, Math.sin(a) * 7.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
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

function desenharOverlay(ctx, titulo, linhas) {
  ctx.fillStyle = 'rgba(3, 10, 18, 0.84)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(titulo, LARGURA / 2, ALTURA / 2 - 60);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 19px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, LARGURA / 2, ALTURA / 2 + 2 + i * 31);
  });
}

function desenhar(ctx, _delta, tempo) {
  desenharEstadio(ctx);

  for (const p of estado.jogadores) desenharJogador(ctx, p, tempo);
  desenharBola(ctx);
  desenharEfeitos(ctx);

  if (estado.rodando && estado.bannerT > 0 && estado.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, estado.bannerT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 62px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.fillStyle = estado.corBanner || '#facc15';
    ctx.strokeText(estado.banner, LARGURA / 2, ALTURA / 2 - 10);
    ctx.fillText(estado.banner, LARGURA / 2, ALTURA / 2 - 10);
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
  vinheta.addColorStop(1, 'rgba(2,6,23,0.35)');
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'GOL! FUTEBOL', [
      '3 contra 3 em campo: faça mais gols que os adversários!',
      'WASD/setas ou botões movem · Espaço ou ⚽ chuta',
      'Clique/toque ou Espaço para começar',
    ]);
  } else if (estado.acabou) {
    const [nos, eles] = estado.pontos;
    const resultado = nos > eles ? 'VITÓRIA!' : nos < eles ? 'DERROTA' : 'EMPATE';
    desenharOverlay(ctx, resultado, [
      `Placar final: Nós ${nos} × ${eles} Eles`,
      'Clique/toque para jogar de novo',
    ]);
  }
}

function bindBotao(id, onStart, onEnd = () => {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    initAudio();
    onStart();
  };
  const end = (e) => {
    e.preventDefault();
    onEnd();
  };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('touchend', end, { passive: false });
  el.addEventListener('touchcancel', end, { passive: false });
  el.addEventListener('mousedown', start);
  el.addEventListener('mouseup', end);
  el.addEventListener('mouseleave', end);
}

// Joystick analógico: um único controle para todas as direções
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
  comandos.joystickX = nx;
  comandos.joystickY = ny;
}

function soltarJoystick() {
  joystickAtivo = false;
  joystickPointerId = null;
  comandos.joystickX = 0;
  comandos.joystickY = 0;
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
bindBotao('btn-chutar', () => {
  if (!estado.rodando) iniciarJogo();
  else chutarHumano();
});
bindBotao('btn-trocar', () => {
  if (!estado.rodando) iniciarJogo();
  else trocarJogador();
});
entrada.aoPressionar('KeyC', trocarJogador);
entrada.aoPressionar('KeyQ', trocarJogador);

entrada.aoPressionar('Space', () => {
  if (!estado.rodando) iniciarJogo();
  else chutarHumano();
});

canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (!estado.rodando) iniciarJogo();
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
