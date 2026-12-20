import {
  criarMotor,
  criarEntrada,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 960;
const ALTURA = 600;
const MUNDO_W = 1600;
const MUNDO_H = 1100;
const ILHA = { cx: 800, cy: 550, rx: 720, ry: 480 };
const RAIO_LUTADOR = 17;
const DURACAO_TEMPESTADE = 75;

const CORES_PARTICULAS = ['#38bdf8', '#facc15', '#a3e635', '#f472b6', '#c084fc', '#fb923c', '#ffffff'];
const CORES_BOTS = ['#f97316', '#ef4444', '#8b5cf6', '#14b8a6', '#eab308', '#ec4899', '#6366f1'];
const NOMES_BOTS = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva', 'Felipe', 'Gabi'];

const ARMAS = [
  { nome: 'Pistola', curto: 'Pistola', dano: 18, cadencia: 0.34, cor: '#94a3b8' },
  { nome: 'Rifle Comum', curto: 'Comum', dano: 23, cadencia: 0.25, cor: '#22c55e' },
  { nome: 'Rifle Raro', curto: 'Raro', dano: 28, cadencia: 0.2, cor: '#3b82f6' },
  { nome: 'Rifle Épico', curto: 'Épico', dano: 34, cadencia: 0.16, cor: '#a855f7' },
  { nome: 'Rifle Lendário', curto: 'Lendário', dano: 42, cadencia: 0.13, cor: '#f59e0b' },
];

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  vida: document.querySelector('#vida'),
  abates: document.querySelector('#abates'),
  vivos: document.querySelector('#vivos'),
  tempestade: document.querySelector('#tempestade'),
  muros: document.querySelector('#muros'),
  arma: document.querySelector('#arma'),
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

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });
const comandos = {
  esquerda: false,
  direita: false,
  cima: false,
  baixo: false,
  joystickX: 0,
  joystickY: 0,
};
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

function somTiro() { tocar(540, 0.06, 'square', 0.05, -220); }
function somTiroBot() { tocar(310, 0.06, 'square', 0.02, -100); }
function somAcerto() { tocar(760, 0.07, 'triangle', 0.05, 170); }
function somBau() {
  [660, 880, 1100].forEach((f, i) => setTimeout(() => tocar(f, 0.13, 'triangle', 0.08), i * 80));
}
function somConstruir() { tocar(240, 0.1, 'square', 0.06, 90); }
function somEliminar() {
  [600, 800, 1000].forEach((f, i) => setTimeout(() => tocar(f, 0.1, 'square', 0.07), i * 60));
}
function somVitoria() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tocar(f, 0.2, 'triangle', 0.09), i * 130));
}
function somDerrota() {
  [320, 250, 180, 110].forEach((f, i) => setTimeout(() => tocar(f, 0.2, 'sawtooth', 0.08), i * 130));
}

const estado = {
  rodando: false,
  acabou: false,
  vitoria: false,
  tempoJogo: 0,
  abates: 0,
  moedas: 0,
  murosRestantes: 3,
  cdMuro: 0,
  regenMuro: 0,
  armaTier: 0,
  jogador: null,
  lutadores: [],
  baus: [],
  decoracoes: [],
  muros: [],
  particulas: [],
  textos: [],
  tiros: [],
  cam: { x: 0, y: 0 },
  botaoAtirar: false,
  mira: { x: LARGURA / 2 + 180, y: ALTURA / 2 },
  tempestade: { x: ILHA.cx, y: ILHA.cy, raio: 760 },
};

function atualizarHUD() {
  const jogador = estado.jogador;
  const vivos = estado.lutadores.filter((l) => l.vivo).length || (jogador ? 1 : 8);
  if (els.vida) els.vida.textContent = String(Math.max(0, Math.ceil(jogador ? jogador.hp : 100)));
  if (els.abates) els.abates.textContent = String(estado.abates);
  if (els.vivos) els.vivos.textContent = String(vivos);
  if (els.tempestade) {
    els.tempestade.textContent = `${Math.max(0, Math.ceil(DURACAO_TEMPESTADE - estado.tempoJogo))}s`;
  }
  if (els.muros) els.muros.textContent = String(estado.murosRestantes);
  if (els.arma) els.arma.textContent = ARMAS[estado.armaTier].curto;
  if (els.moedas) els.moedas.textContent = String(estado.moedas);
}

function pontoNaIlha(margem = 0.88) {
  const ang = realAleatorio(0, Math.PI * 2);
  const r = Math.sqrt(Math.random()) * margem;
  return {
    x: ILHA.cx + Math.cos(ang) * r * ILHA.rx,
    y: ILHA.cy + Math.sin(ang) * r * ILHA.ry,
  };
}

function limitarIlha(obj, fator = 0.96) {
  const rx = ILHA.rx * fator;
  const ry = ILHA.ry * fator;
  const nx = (obj.x - ILHA.cx) / rx;
  const ny = (obj.y - ILHA.cy) / ry;
  const d = Math.hypot(nx, ny);
  if (d > 1) {
    obj.x = ILHA.cx + (nx / d) * rx;
    obj.y = ILHA.cy + (ny / d) * ry;
  }
}

function criarParticula(x, y, cor, forca = 1) {
  const angulo = realAleatorio(0, Math.PI * 2);
  const velocidade = realAleatorio(55, 240) * forca;
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(angulo) * velocidade,
    vy: Math.sin(angulo) * velocidade,
    grav: realAleatorio(10, 45),
    vida: realAleatorio(0.35, 0.85),
    idade: 0,
    cor,
    tamanho: realAleatorio(3, 8),
    tipo: escolher(['quad', 'circ', 'estrela']),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-8, 8),
  });
}

function burst(x, y, cor, n = 10, forca = 1) {
  for (let i = 0; i < n; i += 1) {
    criarParticula(x, y, i % 3 === 0 ? cor : escolher(CORES_PARTICULAS), forca);
  }
}

function iniciarJogo() {
  estado.rodando = true;
  estado.acabou = false;
  estado.vitoria = false;
  estado.tempoJogo = 0;
  estado.abates = 0;
  estado.moedas = lerMoedas();
  estado.murosRestantes = 3;
  estado.cdMuro = 0;
  estado.regenMuro = 5;
  estado.armaTier = 0;
  estado.particulas = [];
  estado.textos = [];
  estado.tiros = [];
  estado.muros = [];
  estado.baus = [];
  estado.decoracoes = [];
  estado.tempestade = { x: ILHA.cx, y: ILHA.cy, raio: 760 };
  estado.mira.x = LARGURA / 2 + 180;
  estado.mira.y = ALTURA / 2;

  const jogador = {
    nome: 'Você',
    ehJogador: true,
    x: ILHA.cx,
    y: ILHA.cy + 120,
    angulo: -Math.PI / 2,
    vel: 235,
    raio: RAIO_LUTADOR,
    hp: 100,
    maxHp: 100,
    vivo: true,
    corCamisa: '#38bdf8',
    corCalca: '#0f172a',
    corPele: '#f2c6a0',
    corCabelo: '#3b2416',
    armaTier: 0,
    cdTiro: 0.25,
    recuo: 0,
    flash: 0,
    passo: 0,
    andando: false,
  };
  estado.jogador = jogador;
  estado.lutadores = [jogador];

  for (let i = 0; i < 7; i += 1) {
    let pt = pontoNaIlha(0.82);
    let tentativas = 0;
    while (Math.hypot(pt.x - jogador.x, pt.y - jogador.y) < 190 && tentativas < 40) {
      pt = pontoNaIlha(0.82);
      tentativas += 1;
    }
    const tier = escolher([0, 1, 1, 2]);
    estado.lutadores.push({
      nome: NOMES_BOTS[i],
      ehJogador: false,
      x: pt.x,
      y: pt.y,
      angulo: realAleatorio(0, Math.PI * 2),
      vel: realAleatorio(105, 145),
      raio: RAIO_LUTADOR,
      hp: 100,
      maxHp: 100,
      vivo: true,
      corCamisa: CORES_BOTS[i % CORES_BOTS.length],
      corCalca: '#1f2937',
      corPele: escolher(['#f2c6a0', '#d99a6c', '#b8734b', '#8d5524']),
      corCabelo: escolher(['#111827', '#3b2416', '#a16207']),
      armaTier: tier,
      cdTiro: realAleatorio(0.4, 1.4),
      recuo: 0,
      flash: 0,
      passo: 0,
      andando: false,
      strafe: Math.random() < 0.5 ? 1 : -1,
      strafeT: realAleatorio(1, 2.5),
      wanderT: 0,
      wanderX: pt.x,
      wanderY: pt.y,
    });
  }

  for (let i = 0; i < 8; i += 1) {
    const pt = pontoNaIlha(0.82);
    estado.baus.push({ x: pt.x, y: pt.y, aberto: false, fase: realAleatorio(0, 6.28) });
  }

  for (let i = 0; i < 68; i += 1) {
    const pt = pontoNaIlha(0.93);
    const tipo = escolher(['arvore', 'arvore', 'arbusto', 'pedra', 'flor']);
    estado.decoracoes.push({
      x: pt.x,
      y: pt.y,
      tipo,
      escala: realAleatorio(0.75, 1.25),
      cor: tipo === 'flor'
        ? escolher(['#f472b6', '#facc15', '#ffffff'])
        : escolher(['#15803d', '#166534', '#22c55e', '#4ade80']),
    });
  }

  estado.cam.x = limitar(jogador.x - LARGURA / 2, 0, MUNDO_W - LARGURA);
  estado.cam.y = limitar(jogador.y - ALTURA / 2, 0, MUNDO_H - ALTURA);
  atualizarHUD();
}

function raioCirculo(ox, oy, dx, dy, cx, cy, r) {
  const fx = cx - ox;
  const fy = cy - oy;
  const tca = fx * dx + fy * dy;
  if (tca < 0) return null;
  const d2 = fx * fx + fy * fy - tca * tca;
  const r2 = r * r;
  if (d2 > r2) return null;
  const thc = Math.sqrt(r2 - d2);
  const t = tca - thc;
  return t >= 0 ? t : null;
}

function raioRetangulo(ox, oy, dx, dy, rect) {
  let tmin = 0;
  let tmax = Infinity;
  const eixos = [
    [ox, dx, rect.x, rect.x + rect.w],
    [oy, dy, rect.y, rect.y + rect.h],
  ];
  for (const [o, d, min, max] of eixos) {
    if (Math.abs(d) < 0.00001) {
      if (o < min || o > max) return null;
    } else {
      let t1 = (min - o) / d;
      let t2 = (max - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin >= 0 ? tmin : null;
}

function aplicarDano(alvo, dano, atirador, silencioso = false) {
  if (!alvo || !alvo.vivo || estado.acabou) return;
  alvo.hp -= dano;
  if (!silencioso) alvo.flash = 0.16;
  if (alvo.hp <= 0) {
    alvo.hp = 0;
    alvo.vivo = false;
    eliminar(alvo, atirador);
  }
}

function eliminar(alvo, atirador) {
  burst(alvo.x, alvo.y, alvo.corCamisa, 26, 1.5);
  if (alvo.ehJogador) {
    estado.rodando = false;
    estado.acabou = true;
    estado.vitoria = false;
    somDerrota();
    atualizarHUD();
    return;
  }
  if (atirador && atirador.ehJogador) {
    estado.abates += 1;
    estado.moedas += 3;
    salvarMoedas();
    estado.textos.push({
      x: alvo.x,
      y: alvo.y - 24,
      texto: `ELIMINOU ${alvo.nome}! +3 moedas`,
      cor: '#facc15',
      idade: 0,
      vida: 1.15,
    });
    somEliminar();
  }
  const restantes = estado.lutadores.filter((l) => l.vivo);
  if (restantes.length === 1 && restantes[0].ehJogador) {
    estado.rodando = false;
    estado.acabou = true;
    estado.vitoria = true;
    somVitoria();
  }
  atualizarHUD();
}

function atirar(atirador) {
  if (!atirador.vivo) return;
  const arma = ARMAS[atirador.armaTier];
  const dx = Math.cos(atirador.angulo);
  const dy = Math.sin(atirador.angulo);
  const alcance = atirador.ehJogador ? 640 : 500;
  let melhor = alcance;
  let alvo = null;
  let muro = null;

  for (const outro of estado.lutadores) {
    if (outro === atirador || !outro.vivo) continue;
    const t = raioCirculo(atirador.x, atirador.y, dx, dy, outro.x, outro.y, outro.raio + 2);
    if (t !== null && t < melhor) {
      melhor = t;
      alvo = outro;
      muro = null;
    }
  }

  for (const w of estado.muros) {
    const t = raioRetangulo(atirador.x, atirador.y, dx, dy, w);
    if (t !== null && t < melhor) {
      melhor = t;
      alvo = null;
      muro = w;
    }
  }

  const hx = atirador.x + dx * melhor;
  const hy = atirador.y + dy * melhor;
  atirador.recuo = 1;

  estado.tiros.push({
    x1: atirador.x + dx * 24,
    y1: atirador.y + dy * 24,
    x2: hx,
    y2: hy,
    cor: atirador.ehJogador ? arma.cor : '#fb7185',
    idade: 0,
    vida: 0.11,
  });

  if (atirador.ehJogador) somTiro();
  else somTiroBot();

  if (alvo) {
    const dano = atirador.ehJogador ? arma.dano : Math.max(8, arma.dano * 0.42);
    aplicarDano(alvo, dano, atirador);
    burst(hx, hy, atirador.ehJogador ? '#38bdf8' : '#fb7185', 6, 0.9);
    somAcerto();
  } else if (muro) {
    const dano = atirador.ehJogador ? arma.dano : Math.max(8, arma.dano * 0.42);
    muro.hp -= dano;
    muro.flash = 0.12;
    burst(hx, hy, '#d6a35c', 5, 0.8);
    if (muro.hp <= 0) {
      const idx = estado.muros.indexOf(muro);
      if (idx >= 0) estado.muros.splice(idx, 1);
      burst(muro.x + muro.w / 2, muro.y + muro.h / 2, '#d6a35c', 16, 1.3);
    }
    somAcerto();
  }
}

function construirMuro() {
  if (!estado.rodando || !estado.jogador || !estado.jogador.vivo) return;
  if (estado.murosRestantes <= 0 || estado.cdMuro > 0) return;
  const p = estado.jogador;
  const dx = Math.cos(p.angulo);
  const dy = Math.sin(p.angulo);
  const cx = p.x + dx * 82;
  const cy = p.y + dy * 82;
  const horizontal = Math.abs(dx) < Math.abs(dy);
  const w = horizontal ? 98 : 24;
  const h = horizontal ? 24 : 98;
  const x = cx - w / 2;
  const y = cy - h / 2;

  if (estado.muros.some((m) => Math.hypot((m.x + m.w / 2) - cx, (m.y + m.h / 2) - cy) < 46)) {
    return;
  }
  estado.muros.push({ x, y, w, h, hp: 80, maxHp: 80, flash: 0 });
  estado.murosRestantes -= 1;
  estado.cdMuro = 0.55;
  estado.regenMuro = 5;
  burst(cx, cy, '#fcd34d', 8, 0.9);
  somConstruir();
  atualizarHUD();
}

function atualizarJogador(dt) {
  const p = estado.jogador;
  if (!p || !p.vivo) return;

  let mx = 0;
  let my = 0;
  if (entrada.pressionada('KeyA') || entrada.pressionada('ArrowLeft') || comandos.esquerda) mx -= 1;
  if (entrada.pressionada('KeyD') || entrada.pressionada('ArrowRight') || comandos.direita) mx += 1;
  if (entrada.pressionada('KeyW') || entrada.pressionada('ArrowUp') || comandos.cima) my -= 1;
  if (entrada.pressionada('KeyS') || entrada.pressionada('ArrowDown') || comandos.baixo) my += 1;
  mx += comandos.joystickX;
  my += comandos.joystickY;

  const forca = Math.hypot(mx, my);
  if (forca > 0.18) {
    p.x += (mx / forca) * p.vel * dt;
    p.y += (my / forca) * p.vel * dt;
    p.passo += dt * 10;
    p.andando = true;
  } else {
    p.andando = false;
  }
  limitarIlha(p);

  let alvoX = estado.cam.x + estado.mira.x;
  let alvoY = estado.cam.y + estado.mira.y;

  // No botão de atirar, mira automaticamente no adversário mais próximo
  if (estado.botaoAtirar && !entrada.ponteiro.pressionado) {
    let maisPerto = 640;
    let alvo = null;
    for (const outro of estado.lutadores) {
      if (outro.ehJogador || !outro.vivo) continue;
      const d = Math.hypot(outro.x - p.x, outro.y - p.y);
      if (d < maisPerto) {
        maisPerto = d;
        alvo = outro;
      }
    }
    if (alvo) {
      alvoX = alvo.x;
      alvoY = alvo.y;
    }
  }

  p.angulo = Math.atan2(alvoY - p.y, alvoX - p.x);
  p.cdTiro = Math.max(0, p.cdTiro - dt);
  p.recuo = Math.max(0, p.recuo - dt * 6);
  p.flash = Math.max(0, p.flash - dt);

  const arma = ARMAS[estado.armaTier];
  if (
    (entrada.ponteiro.pressionado || entrada.pressionada('Space') || estado.botaoAtirar)
    && p.cdTiro <= 0
  ) {
    p.cdTiro = arma.cadencia;
    atirar(p);
  }
}

function atualizarBots(dt) {
  const storm = estado.tempestade;

  for (const bot of estado.lutadores) {
    if (bot.ehJogador || !bot.vivo) continue;
    bot.cdTiro = Math.max(0, bot.cdTiro - dt);
    bot.recuo = Math.max(0, bot.recuo - dt * 6);
    bot.flash = Math.max(0, bot.flash - dt);
    bot.strafeT -= dt;
    if (bot.strafeT <= 0) {
      bot.strafe *= -1;
      bot.strafeT = realAleatorio(1.2, 2.8);
    }

    const distStorm = Math.hypot(bot.x - storm.x, bot.y - storm.y);
    let alvo = null;
    let menor = 520;
    for (const outro of estado.lutadores) {
      if (outro === bot || !outro.vivo) continue;
      const d = Math.hypot(outro.x - bot.x, outro.y - bot.y);
      const peso = outro.ehJogador ? 0.8 : 1;
      if (d * peso < menor) {
        menor = d * peso;
        alvo = outro;
      }
    }

    let mx = 0;
    let my = 0;
    if (distStorm > storm.raio - 40) {
      mx = storm.x - bot.x;
      my = storm.y - bot.y;
      if (alvo) bot.angulo = Math.atan2(alvo.y - bot.y, alvo.x - bot.x);
    } else if (alvo) {
      const dx = alvo.x - bot.x;
      const dy = alvo.y - bot.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      if (d > 270) {
        mx = nx;
        my = ny;
      } else if (d < 150) {
        mx = -nx;
        my = -ny;
      } else {
        mx = -ny * bot.strafe;
        my = nx * bot.strafe;
      }
      bot.angulo = Math.atan2(dy, dx);
      if (bot.cdTiro <= 0 && d < 480) {
        bot.cdTiro = Math.max(0.55, ARMAS[bot.armaTier].cadencia * 2.3) + realAleatorio(0, 0.35);
        bot.angulo = Math.atan2(dy, dx) + realAleatorio(-0.1, 0.1);
        atirar(bot);
      }
    } else {
      bot.wanderT -= dt;
      if (bot.wanderT <= 0) {
        bot.wanderT = realAleatorio(1.5, 3.5);
        const pt = pontoNaIlha(0.75);
        bot.wanderX = pt.x;
        bot.wanderY = pt.y;
      }
      mx = bot.wanderX - bot.x;
      my = bot.wanderY - bot.y;
    }

    for (const outro of estado.lutadores) {
      if (outro === bot || !outro.vivo) continue;
      const dx = bot.x - outro.x;
      const dy = bot.y - outro.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < 42) {
        mx += (dx / d) * 0.8;
        my += (dy / d) * 0.8;
      }
    }

    if (Math.hypot(mx, my) > 0.01) {
      const fator = Math.hypot(mx, my);
      bot.x += (mx / fator) * bot.vel * dt;
      bot.y += (my / fator) * bot.vel * dt;
      bot.passo += dt * 10;
      bot.andando = true;
    } else {
      bot.andando = false;
    }
    limitarIlha(bot);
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

  for (const muro of estado.muros) {
    if (muro.flash > 0) muro.flash = Math.max(0, muro.flash - dt);
  }
}

function atualizar(dt) {
  atualizarEfeitos(dt);
  if (!estado.rodando) return;

  estado.tempoJogo += dt;
  const progressoStorm = limitar(
    (estado.tempoJogo - 6) / (DURACAO_TEMPESTADE - 6),
    0,
    1,
  );
  estado.tempestade.raio = 760 - 640 * progressoStorm;
  const danoTempestade = 7 + progressoStorm * 9;

  const ponteiro = entrada.ponteiro;
  if (ponteiro.dentro || ponteiro.pressionado) {
    estado.mira.x = ponteiro.x;
    estado.mira.y = ponteiro.y;
  }
  estado.mira.x = limitar(estado.mira.x, 0, LARGURA);
  estado.mira.y = limitar(estado.mira.y, 0, ALTURA);

  estado.cdMuro = Math.max(0, estado.cdMuro - dt);
  if (estado.murosRestantes < 5) {
    estado.regenMuro -= dt;
    if (estado.regenMuro <= 0) {
      estado.murosRestantes += 1;
      estado.regenMuro = 5;
      atualizarHUD();
    }
  }

  atualizarJogador(dt);
  atualizarBots(dt);

  const jogador = estado.jogador;
  if (jogador) {
    estado.cam.x = limitar(jogador.x - LARGURA / 2, 0, MUNDO_W - LARGURA);
    estado.cam.y = limitar(jogador.y - ALTURA / 2, 0, MUNDO_H - ALTURA);
  }

  // Baús
  for (const bau of estado.baus) {
    if (bau.aberto) continue;
    if (jogador && jogador.vivo && Math.hypot(jogador.x - bau.x, jogador.y - bau.y) < 32) {
      bau.aberto = true;
      let msg;
      if (estado.armaTier < ARMAS.length - 1) {
        estado.armaTier += 1;
        jogador.armaTier = estado.armaTier;
        msg = ARMAS[estado.armaTier].nome;
      } else {
        estado.murosRestantes = Math.min(5, estado.murosRestantes + 1);
        msg = 'Muro extra';
      }
      jogador.hp = Math.min(jogador.maxHp, jogador.hp + 25);
      estado.textos.push({
        x: jogador.x,
        y: jogador.y - 34,
        texto: `Baú: ${msg}!`,
        cor: '#fde047',
        idade: 0,
        vida: 1.3,
      });
      burst(bau.x, bau.y, '#fde047', 18, 1.2);
      somBau();
    }
  }

  // Tempestade machuca quem estiver fora do círculo
  const storm = estado.tempestade;
  for (const lutador of estado.lutadores) {
    if (!lutador.vivo) continue;
    const dist = Math.hypot(lutador.x - storm.x, lutador.y - storm.y);
    if (dist > storm.raio) {
      aplicarDano(lutador, danoTempestade * dt, null, true);
    }
  }

  if (estado.rodando && estado.jogador && estado.jogador.vivo) {
    const vivos = estado.lutadores.filter((l) => l.vivo).length;
    if (vivos === 1) {
      estado.rodando = false;
      estado.acabou = true;
      estado.vitoria = true;
      somVitoria();
    }
  }

  atualizarHUD();
}

function desenharFundoTela(ctx, tempo) {
  const mar = ctx.createLinearGradient(0, 0, 0, ALTURA);
  mar.addColorStop(0, '#0ea5e9');
  mar.addColorStop(1, '#075985');
  ctx.fillStyle = mar;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = 40 + i * 68;
    const desloc = (tempo * (12 + i * 2)) % 120;
    ctx.beginPath();
    for (let x = -120; x <= LARGURA + 120; x += 60) {
      const yy = y + Math.sin((x + desloc) * 0.02 + i) * 4;
      if (x === -120) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function desenharIlha(ctx) {
  // Sombra da ilha
  ctx.fillStyle = 'rgba(2, 24, 43, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ILHA.cx + 8, ILHA.cy + 14, ILHA.rx + 34, ILHA.ry + 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Areia
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(ILHA.cx, ILHA.cy, ILHA.rx + 26, ILHA.ry + 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Grama
  const grama = ctx.createRadialGradient(ILHA.cx - 160, ILHA.cy - 120, 80, ILHA.cx, ILHA.cy, 820);
  grama.addColorStop(0, '#4ade80');
  grama.addColorStop(1, '#166534');
  ctx.fillStyle = grama;
  ctx.beginPath();
  ctx.ellipse(ILHA.cx, ILHA.cy, ILHA.rx, ILHA.ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Manchas de grama
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#052e16';
  for (let i = 0; i < 18; i += 1) {
    const a = i * 2.17;
    const r = 0.25 + (i % 5) * 0.13;
    ctx.beginPath();
    ctx.ellipse(
      ILHA.cx + Math.cos(a) * r * ILHA.rx,
      ILHA.cy + Math.sin(a) * r * ILHA.ry,
      62 + (i % 4) * 18,
      34 + (i % 3) * 12,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

function desenharDecoracoes(ctx) {
  for (const d of estado.decoracoes) {
    const e = d.escala;
    if (d.tipo === 'arvore') {
      ctx.fillStyle = 'rgba(15,23,42,0.2)';
      ctx.beginPath();
      ctx.ellipse(d.x + 6, d.y + 10, 18 * e, 8 * e, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(d.x - 5 * e, d.y - 4 * e, 10 * e, 18 * e);
      ctx.fillStyle = d.cor;
      ctx.beginPath();
      ctx.arc(d.x, d.y - 16 * e, 22 * e, 0, Math.PI * 2);
      ctx.arc(d.x - 15 * e, d.y - 6 * e, 16 * e, 0, Math.PI * 2);
      ctx.arc(d.x + 15 * e, d.y - 6 * e, 16 * e, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(d.x - 6 * e, d.y - 23 * e, 9 * e, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.tipo === 'arbusto') {
      ctx.fillStyle = d.cor;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 15 * e, 0, Math.PI * 2);
      ctx.arc(d.x - 12 * e, d.y + 3 * e, 11 * e, 0, Math.PI * 2);
      ctx.arc(d.x + 12 * e, d.y + 3 * e, 11 * e, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.tipo === 'pedra') {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 14 * e, 10 * e, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(d.x - 4 * e, d.y - 3 * e, 6 * e, 3 * e, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = d.cor;
      for (let i = 0; i < 5; i += 1) {
        const a = (Math.PI * 2 * i) / 5;
        ctx.beginPath();
        ctx.arc(d.x + Math.cos(a) * 5 * e, d.y + Math.sin(a) * 5 * e, 3 * e, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function desenharBaus(ctx, tempo) {
  for (const bau of estado.baus) {
    const pulso = 1 + Math.sin(tempo * 4 + bau.fase) * 0.05;
    ctx.save();
    ctx.translate(bau.x, bau.y);
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!bau.aberto) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 28 * pulso, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(pulso, pulso);
    ctx.fillStyle = bau.aberto ? '#78552a' : '#d97706';
    ctx.fillRect(-15, -12, 30, 24);
    ctx.fillStyle = bau.aberto ? '#5b3f20' : '#f59e0b';
    ctx.fillRect(-15, -18, 30, 11);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-15, -18, 30, 30);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-3, -9, 6, 9);
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(0, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (!bau.aberto) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(-8, -20 + Math.sin(tempo * 5 + bau.fase) * 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function desenharMuros(ctx) {
  for (const muro of estado.muros) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(muro.x + 4, muro.y + 6, muro.w, muro.h);

    ctx.fillStyle = muro.flash > 0 ? '#ffffff' : '#b45309';
    ctx.fillRect(muro.x, muro.y, muro.w, muro.h);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(muro.x, muro.y, muro.w, muro.h);

    ctx.strokeStyle = 'rgba(120,53,15,0.55)';
    ctx.lineWidth = 1.5;
    if (muro.w > muro.h) {
      for (let x = muro.x + 16; x < muro.x + muro.w; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, muro.y + 2);
        ctx.lineTo(x, muro.y + muro.h - 2);
        ctx.stroke();
      }
    } else {
      for (let y = muro.y + 16; y < muro.y + muro.h; y += 18) {
        ctx.beginPath();
        ctx.moveTo(muro.x + 2, y);
        ctx.lineTo(muro.x + muro.w - 2, y);
        ctx.stroke();
      }
    }

    if (muro.hp < muro.maxHp) {
      const p = Math.max(0, muro.hp / muro.maxHp);
      const bw = Math.max(30, muro.w);
      const bx = muro.x + muro.w / 2 - bw / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(bx, muro.y - 9, bw, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bx, muro.y - 9, bw * p, 4);
    }
    ctx.restore();
  }
}

function desenharLutador(ctx, l, tempo) {
  if (!l.vivo) return;
  const arma = ARMAS[l.armaTier];

  ctx.save();
  ctx.translate(l.x, l.y);

  // Sombra
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anel do jogador
  if (l.ehJogador) {
    ctx.strokeStyle = 'rgba(56,189,248,0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.rotate(l.angulo);

  const recuo = l.recuo * 4;
  const passo = l.andando ? l.passo : 0;

  // Mochila atrás do tronco
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = 'rgba(15,23,42,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-14, 0, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pernas / calça e botas
  for (const lado of [-1, 1]) {
    const swing = l.andando ? Math.sin(passo + (lado > 0 ? Math.PI : 0)) * 7 : 0;
    const quadrilX = -7;
    const quadrilY = lado * 7;
    const peX = -25 + swing;
    const peY = lado * 10;
    const joelhoX = (quadrilX + peX) / 2 + 2;
    const joelhoY = (quadrilY + peY) / 2 + lado * 1.5;

    ctx.strokeStyle = l.corCalca;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(quadrilX, quadrilY);
    ctx.lineTo(joelhoX, joelhoY);
    ctx.lineTo(peX, peY);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(peX - 2, peY, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(peX - 3, peY - 1.5, 3.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tronco / camiseta visto de cima
  ctx.fillStyle = l.flash > 0 ? '#ffffff' : l.corCamisa;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 19, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(-6, -6, 9, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Braços segurando a arma
  for (const lado of [-1, 1]) {
    const ombroX = 5;
    const ombroY = lado * 13;
    const cotoveloX = 14 - recuo * 0.5;
    const cotoveloY = lado * 12;
    const maoX = 30 - recuo;
    const maoY = lado * 4.5;

    ctx.strokeStyle = l.corCamisa;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ombroX, ombroY);
    ctx.lineTo(cotoveloX, cotoveloY);
    ctx.stroke();

    ctx.strokeStyle = l.corPele;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cotoveloX, cotoveloY);
    ctx.lineTo(maoX, maoY);
    ctx.stroke();

    ctx.fillStyle = l.corPele;
    ctx.beginPath();
    ctx.arc(maoX, maoY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arma na frente
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(18 - recuo, -4.5, 32, 9);
  ctx.fillStyle = arma.cor;
  ctx.fillRect(24 - recuo, -3, 14, 6);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(46 - recuo, -2, 7, 4);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(21 - recuo, -8, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça e cabelo vistos de cima
  ctx.fillStyle = l.corPele;
  ctx.beginPath();
  ctx.arc(2, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = l.corCabelo;
  ctx.beginPath();
  ctx.arc(-1, 0, 11, Math.PI * 0.52, Math.PI * 1.48);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, 0, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(8, -4, 1.8, 0, Math.PI * 2);
  ctx.arc(8, 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Nome e barra de vida
  if (!l.ehJogador) {
    ctx.textAlign = 'center';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,0.8)';
    ctx.strokeText(l.nome, 0, -38);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(l.nome, 0, -38);
    if (l.hp < l.maxHp) {
      const bw = 38;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(-bw / 2, -33, bw, 5);
      ctx.fillStyle = l.hp / l.maxHp > 0.4 ? '#22c55e' : '#f97316';
      ctx.fillRect(-bw / 2, -33, bw * Math.max(0, l.hp / l.maxHp), 5);
    }
  } else {
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,0.8)';
    ctx.strokeText('VOCÊ', 0, -36);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('VOCÊ', 0, -36);
  }
  ctx.restore();
}

function desenharMundo(ctx, tempo) {
  desenharIlha(ctx);
  desenharDecoracoes(ctx);
  desenharBaus(ctx, tempo);
  desenharMuros(ctx);

  const ordenados = [...estado.lutadores].filter((l) => l.vivo).sort((a, b) => a.y - b.y);
  for (const l of ordenados) desenharLutador(ctx, l, tempo);

  // Tiros
  for (const tiro of estado.tiros) {
    const progresso = tiro.idade / tiro.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.strokeStyle = tiro.cor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tiro.x1, tiro.y1);
    ctx.lineTo(tiro.x2, tiro.y2);
    ctx.stroke();
    ctx.restore();
  }

  // Partículas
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

  // Textos flutuantes
  for (const texto of estado.textos) {
    const progresso = texto.idade / texto.vida;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progresso);
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.strokeText(texto.texto, texto.x, texto.y - progresso * 34);
    ctx.fillStyle = texto.cor;
    ctx.fillText(texto.texto, texto.x, texto.y - progresso * 34);
    ctx.restore();
  }

  // Tempestade (fora do círculo seguro)
  const storm = estado.tempestade;
  const cam = estado.cam;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cam.x, cam.y, LARGURA, ALTURA);
  ctx.closePath();
  ctx.moveTo(storm.x + storm.raio, storm.y);
  ctx.arc(storm.x, storm.y, storm.raio, 0, Math.PI * 2, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(126,34,206,0.36)';
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(216,180,254,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.raio, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function desenharMira(ctx) {
  const p = estado.jogador;
  if (!p || !p.vivo) return;
  const { x, y } = estado.mira;
  const pulso = Math.max(0, p.recuo) * 4;

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 11 + pulso, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * (17 + pulso), 0);
    ctx.lineTo(lado * (26 + pulso), 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, lado * (17 + pulso));
    ctx.lineTo(0, lado * (26 + pulso));
    ctx.stroke();
  }
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharAvisoTempestade(ctx) {
  const p = estado.jogador;
  if (!p || !p.vivo) return;
  const storm = estado.tempestade;
  const dist = Math.hypot(p.x - storm.x, p.y - storm.y);
  if (dist <= storm.raio) return;

  ctx.save();
  const pulso = 0.5 + Math.sin(estado.tempoJogo * 8) * 0.2;
  ctx.strokeStyle = `rgba(192,132,252,${pulso})`;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, LARGURA - 10, ALTURA - 10);
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(2,6,23,0.8)';
  ctx.strokeText('TEMPESTADE!', LARGURA / 2, 74);
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText('TEMPESTADE!', LARGURA / 2, 74);
  ctx.restore();
}

function desenharOverlay(ctx, titulo, linhas) {
  ctx.fillStyle = 'rgba(4, 10, 26, 0.84)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText(titulo, LARGURA / 2, ALTURA / 2 - 66);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, sans-serif';
  linhas.forEach((linha, i) => {
    ctx.fillText(linha, LARGURA / 2, ALTURA / 2 - 4 + i * 31);
  });
}

function desenhar(ctx, _delta, tempo) {
  ctx.save();
  if (estado.tempestade && estado.tempoJogo > 6) {
    ctx.translate(
      (Math.random() - 0.5) * 1.2,
      (Math.random() - 0.5) * 1.2,
    );
  }

  desenharFundoTela(ctx, tempo);

  if (estado.rodando || estado.acabou) {
    const cam = estado.cam;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    desenharMundo(ctx, tempo);
    ctx.restore();
    desenharAvisoTempestade(ctx);
    if (estado.rodando) desenharMira(ctx);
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
  vinheta.addColorStop(1, 'rgba(2,6,23,0.34)');
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  if (!estado.rodando && !estado.acabou) {
    desenharOverlay(ctx, 'ILHA DA TEMPESTADE', [
      'Battle royale de paintball: seja o último sobrevivente!',
      'WASD/setas ou joystick movem · Mouse/dedo miram e atiram',
      'B ou 🧱 constrói muro · colete baús e fuja da tempestade',
      'Clique/toque ou Espaço para começar',
    ]);
  } else if (estado.acabou) {
    const vivos = estado.lutadores.filter((l) => l.vivo).length;
    if (estado.vitoria) {
      desenharOverlay(ctx, 'VITÓRIA! #1', [
        `Abates: ${estado.abates}`,
        'Você foi o último sobrevivente da ilha!',
        'Clique/toque para jogar de novo',
      ]);
    } else {
      desenharOverlay(ctx, 'ELIMINADO', [
        `Colocação: #${Math.min(8, vivos + 1)} · Abates: ${estado.abates}`,
        'A tempestade ou os rivais acabaram com você.',
        'Clique/toque para jogar de novo',
      ]);
    }
  }
}

function bindBotao(id, onStart, onEnd = () => {}) {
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

bindBotao('btn-construir', construirMuro);
bindBotao('btn-atirar', () => { estado.botaoAtirar = true; }, () => { estado.botaoAtirar = false; });
entrada.aoPressionar('KeyB', construirMuro);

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
