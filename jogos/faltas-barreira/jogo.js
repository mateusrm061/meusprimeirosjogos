import {
  criarMotor,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 960;
const ALTURA = 600;

const GOL = { x1: 270, x2: 690, fundoY: 32, linhaY: 92 };
const BOLA_INICIO = { x: 480, y: 470 };
const BOLA_RAIO = 12;
const TOTAL_CHUTES = 5;
const CONTAS_KEY = 'faltas_barreira_contas_v1';
const CONTA_ATIVA_KEY = 'faltas_barreira_conta_ativa';
const CURVA_VELOCIDADE = 1.9;
const PAINEL_CONTROLES = { x: 160, y: 534, w: 640, h: 54 };
const BARRA_FORCA = { x: 176, y: 558, w: 292, h: 18 };
const BARRA_CURVA = { x: 492, y: 558, w: 292, h: 18 };
const VERDE_MEIA_INICIAL = 0.10;
const VERDE_MEIA_MIN = 0.04;
const VERDE_ENCOLHE_MOVIMENTO = 0.00035;
const VERDE_ENCOLHE_TEMPO = 0.008;
const DEFENSOR_RAIO = 17;
const GOLEIRO_RAIO = 19;
const GOLEIRO_Y = 118;

const canvas = document.querySelector('#tela');
if (!canvas) throw new Error('Canvas #tela não encontrado.');

const els = {
  gols: document.querySelector('#gols'),
  barreira: document.querySelector('#barreira'),
  cobrancas: document.querySelector('#cobrancas'),
  recorde: document.querySelector('#recorde'),
};

const telaConta = document.querySelector('#tela-conta');
const jogoArea = document.querySelector('#jogo-area');
const formConta = document.querySelector('#form-conta');
const campoApelido = document.querySelector('#campo-apelido');
const campoNascimento = document.querySelector('#campo-nascimento');
const campoSenha = document.querySelector('#campo-senha');
const avisoConta = document.querySelector('#aviso-conta');
const btnEntrar = document.querySelector('#btn-entrar');
const perfil = document.querySelector('#perfil');
const perfilApelido = document.querySelector('#perfil-apelido');
const perfilRecorde = document.querySelector('#perfil-recorde');
const btnSair = document.querySelector('#btn-sair');

let audioCtx = null;
let contaAtual = null;

const estado = {
  fase: 'mira', // mira | chute | resultado | fim
  tempo: 0,
  tempoResultado: 0,
  gols: 0,
  barreiras: 0,
  cobrancas: 0,
  recorde: 0,
  autenticado: false,
  novoRecorde: false,
  verdeMeiaLargura: VERDE_MEIA_INICIAL,
  barraP: 0.15,
  barraDir: 1,
  barraVel: 0.85,
  curva: 0,
  chuteFora: false,
  chuteVerde: false,
  bolaInicio: { x: BOLA_INICIO.x, y: BOLA_INICIO.y },
  bola: {
    x: BOLA_INICIO.x,
    y: BOLA_INICIO.y,
    vx: 0,
    vy: 0,
    rot: 0,
  },
  parede: [],
  goleiro: { x: 480, y: GOLEIRO_Y, puloT: 0, ladoPulo: 0 },
  arrastando: false,
  arrastandoCurva: false,
  ponteiro: { x: BOLA_INICIO.x, y: BOLA_INICIO.y - 170 },
  mira: {
    dx: 0,
    dy: -1,
    distancia: 170,
    valida: false,
    forca: { p: 0.53, zona: 'verde', cor: '#22c55e', rotulo: 'CHUTE' },
  },
  banner: '',
  corBanner: '#facc15',
  bannerT: 0,
  particulas: [],
  ondas: [],
};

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
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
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

function somChute() {
  tocar(180, 0.09, 'triangle', 0.13, -80);
}

function somGol() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.18, 'triangle', 0.09), i * 105);
  });
}

function somBarreira() {
  tocar(110, 0.2, 'square', 0.14, -40);
  setTimeout(() => tocar(80, 0.16, 'triangle', 0.1, -20), 50);
}

function somDefesa() {
  tocar(220, 0.12, 'square', 0.08, -70);
  setTimeout(() => tocar(170, 0.15, 'triangle', 0.07, -40), 70);
}

function somFora() {
  tocar(190, 0.2, 'sawtooth', 0.07, -70);
}

function somFim() {
  [660, 660, 520].forEach((f, i) => {
    setTimeout(() => tocar(f, 0.2, 'square', 0.07), i * 180);
  });
}

function atualizarHUD() {
  if (els.gols) els.gols.textContent = String(estado.gols);
  if (els.barreira) els.barreira.textContent = String(estado.barreiras);
  if (els.cobrancas) els.cobrancas.textContent = `${estado.cobrancas}/${TOTAL_CHUTES}`;
  if (els.recorde) els.recorde.textContent = String(Math.max(estado.recorde, estado.gols));
}

function coordenadasCanvas(evento) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evento.clientX - rect.left) / rect.width) * LARGURA,
    y: ((evento.clientY - rect.top) / rect.height) * ALTURA,
  };
}

function classificarForca(p) {
  const verdeInicio = 0.5 - estado.verdeMeiaLargura;
  const verdeFim = 0.5 + estado.verdeMeiaLargura;
  if (p >= verdeInicio && p <= verdeFim) {
    return { zona: 'verde', cor: '#22c55e', rotulo: 'CHUTE' };
  }
  if (p >= 0.25 && p <= 0.75) {
    return { zona: 'amarelo', cor: '#facc15', rotulo: 'PASSE' };
  }
  return { zona: 'vermelho', cor: '#ef4444', rotulo: 'FORA' };
}

function encolherVerde(quantidade) {
  estado.verdeMeiaLargura = Math.max(
    VERDE_MEIA_MIN,
    estado.verdeMeiaLargura - quantidade,
  );
}

function atualizarMira() {
  const b = estado.bola;
  const dx = estado.ponteiro.x - b.x;
  const dy = estado.ponteiro.y - b.y;
  const distancia = Math.hypot(dx, dy);
  const valida = distancia >= 32 && dy < -25;
  estado.mira.dx = distancia > 0 ? dx / distancia : 0;
  estado.mira.dy = distancia > 0 ? dy / distancia : -1;
  estado.mira.distancia = distancia;
  estado.mira.valida = valida;
  const p = limitar(estado.barraP, 0, 1);
  estado.mira.forca = { p, ...classificarForca(p) };
}

function atualizarCurva(x) {
  const valor = limitar(((x - BARRA_CURVA.x) / BARRA_CURVA.w) * 2 - 1, -1, 1);
  estado.curva = Math.abs(valor) < 0.08 ? 0 : valor;
}

function rotuloCurva(valor) {
  if (valor < -0.08) return 'ESQUERDA';
  if (valor > 0.08) return 'DIREITA';
  return 'RETA';
}

function escolherBolaInicio() {
  const anterior = estado.bolaInicio;
  let bx = realAleatorio(350, 610);
  let by = realAleatorio(435, 505);
  for (let tentativa = 0; tentativa < 8; tentativa += 1) {
    if (Math.hypot(bx - anterior.x, by - anterior.y) >= 70) break;
    bx = realAleatorio(350, 610);
    by = realAleatorio(435, 505);
  }
  return { x: bx, y: by };
}

function criarParede(bx, by) {
  const anterior = estado.parede.length ? estado.parede[1] : null;
  let centroX = 480;
  let y = 285;
  for (let tentativa = 0; tentativa < 8; tentativa += 1) {
    const f = realAleatorio(0.45, 0.55);
    const deslocamento = realAleatorio(-30, 30);
    centroX = bx + (480 - bx) * f + deslocamento;
    y = by + (GOL.linhaY - by) * f;
    if (!anterior || Math.hypot(centroX - anterior.x, y - anterior.y) > 45) break;
  }
  estado.parede = [0, 1, 2, 3].map((i) => ({
    x: centroX + (i - 1.5) * 34,
    y: y + (i % 2 === 0 ? 0 : 3),
    fase: realAleatorio(0, Math.PI * 2),
  }));
}

function prepararCobranca() {
  estado.fase = 'mira';
  estado.tempoResultado = 0;
  estado.arrastando = false;
  estado.arrastandoCurva = false;
  estado.banner = '';
  estado.bannerT = 0;
  estado.verdeMeiaLargura = VERDE_MEIA_INICIAL;
  estado.barraP = realAleatorio(0.08, 0.22);
  estado.barraDir = 1;
  estado.barraVel = realAleatorio(0.78, 0.95);
  estado.curva = 0;
  estado.chuteFora = false;
  estado.chuteVerde = false;

  const inicio = escolherBolaInicio();
  estado.bolaInicio.x = inicio.x;
  estado.bolaInicio.y = inicio.y;
  estado.bola.x = inicio.x;
  estado.bola.y = inicio.y;
  estado.bola.vx = 0;
  estado.bola.vy = 0;
  estado.bola.rot = 0;

  estado.ponteiro.x = inicio.x;
  estado.ponteiro.y = inicio.y - 170;

  estado.goleiro.x = 480 + Math.sin(estado.tempo * 1.8) * 52;
  estado.goleiro.y = GOLEIRO_Y;
  estado.goleiro.puloT = 0;
  estado.goleiro.ladoPulo = 0;

  criarParede(inicio.x, inicio.y);
  atualizarMira();
}

function iniciarJogo() {
  estado.fase = 'mira';
  estado.tempo = 0;
  estado.gols = 0;
  estado.barreiras = 0;
  estado.cobrancas = 0;
  estado.novoRecorde = false;
  estado.particulas = [];
  estado.ondas = [];
  prepararCobranca();
  atualizarHUD();
}

function lerContas() {
  try {
    const dados = JSON.parse(localStorage.getItem(CONTAS_KEY) || '{}');
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return {};
    return dados;
  } catch {
    return {};
  }
}

function salvarContas(contas) {
  try {
    localStorage.setItem(CONTAS_KEY, JSON.stringify(contas));
    return true;
  } catch {
    return false;
  }
}

function chaveConta(apelido) {
  return apelido.trim().toLocaleLowerCase('pt-BR');
}

function apelidoValido(apelido) {
  if (apelido.length < 3 || apelido.length > 20) return false;
  return /^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(apelido);
}

function nascimentoValido(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  if (ano < 1900) return false;
  const data = new Date(ano, mes - 1, dia);
  if (
    data.getFullYear() !== ano
    || data.getMonth() !== mes - 1
    || data.getDate() !== dia
  ) {
    return false;
  }
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return data <= hoje;
}

function gerarSalt() {
  const bytes = new Uint8Array(16);
  try {
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
  } catch {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashSenha(senha, salt) {
  const texto = `${salt}:${senha}`;
  if (window.crypto && window.crypto.subtle) {
    try {
      const buffer = await window.crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(texto),
      );
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // usa o hash alternativo abaixo
    }
  }
  let h1 = 0xdeadbeef ^ texto.length;
  let h2 = 0x41c6ce57 ^ texto.length;
  for (let i = 0; i < texto.length; i += 1) {
    const ch = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function mostrarAvisoConta(mensagem) {
  if (avisoConta) avisoConta.textContent = mensagem;
}

function limparAvisoConta() {
  if (avisoConta) avisoConta.textContent = '';
}

function atualizarPerfil() {
  if (!perfil) return;
  if (!contaAtual) {
    perfil.hidden = true;
    return;
  }
  perfil.hidden = false;
  if (perfilApelido) perfilApelido.textContent = contaAtual.apelido;
  if (perfilRecorde) {
    const recorde = Math.max(0, parseInt(contaAtual.recorde, 10) || 0);
    perfilRecorde.textContent = `🏆 ${recorde}`;
  }
  perfil.title = `Partidas: ${contaAtual.partidas || 0} · Gols totais: ${contaAtual.totalGols || 0}`;
}

function salvarProgressoConta() {
  if (!contaAtual) return;
  const contas = lerContas();
  const chave = chaveConta(contaAtual.apelido);
  if (!contas[chave]) return;
  contas[chave].recorde = contaAtual.recorde || 0;
  contas[chave].totalGols = contaAtual.totalGols || 0;
  contas[chave].partidas = contaAtual.partidas || 0;
  salvarContas(contas);
}

function entrarNaConta(conta) {
  contaAtual = conta;
  try {
    localStorage.setItem(CONTA_ATIVA_KEY, chaveConta(conta.apelido));
  } catch {
    // segue sem lembrar a sessão
  }
  estado.autenticado = true;
  estado.arrastando = false;
  estado.arrastandoCurva = false;
  estado.recorde = Math.max(0, parseInt(conta.recorde, 10) || 0);
  if (formConta) formConta.reset();
  if (telaConta) telaConta.hidden = true;
  if (jogoArea) jogoArea.hidden = false;
  limparAvisoConta();
  atualizarPerfil();
  iniciarJogo();
}

function sairDaConta() {
  contaAtual = null;
  estado.autenticado = false;
  estado.arrastando = false;
  estado.arrastandoCurva = false;
  try {
    localStorage.removeItem(CONTA_ATIVA_KEY);
  } catch {
    // sem localStorage
  }
  if (perfil) perfil.hidden = true;
  if (jogoArea) jogoArea.hidden = true;
  if (telaConta) telaConta.hidden = false;
  if (formConta) formConta.reset();
  limparAvisoConta();
}

function restaurarSessao() {
  try {
    const chave = localStorage.getItem(CONTA_ATIVA_KEY);
    if (!chave) return false;
    const contas = lerContas();
    const conta = contas[chave];
    if (!conta) return false;
    entrarNaConta(conta);
    return true;
  } catch {
    return false;
  }
}

function mostrarTelaConta() {
  estado.autenticado = false;
  if (perfil) perfil.hidden = true;
  if (jogoArea) jogoArea.hidden = true;
  if (telaConta) telaConta.hidden = false;
}

async function aoEnviarFormulario(evento) {
  evento.preventDefault();
  limparAvisoConta();
  if (!campoApelido || !campoNascimento || !campoSenha || !btnEntrar) return;

  const apelido = campoApelido.value.trim();
  const nascimento = campoNascimento.value;
  const senha = campoSenha.value;

  if (!apelidoValido(apelido)) {
    mostrarAvisoConta('O apelido precisa ter de 3 a 20 letras, sem espaços.');
    campoApelido.focus();
    return;
  }
  if (!nascimentoValido(nascimento)) {
    mostrarAvisoConta('Informe o dia em que você nasceu.');
    campoNascimento.focus();
    return;
  }
  if (senha.length < 4) {
    mostrarAvisoConta('A senha precisa ter pelo menos 4 caracteres.');
    campoSenha.focus();
    return;
  }

  btnEntrar.disabled = true;
  const textoOriginal = btnEntrar.textContent;
  btnEntrar.textContent = 'Salvando...';
  try {
    const contas = lerContas();
    const chave = chaveConta(apelido);
    const existente = contas[chave];

    if (existente) {
      if (existente.nascimento !== nascimento) {
        mostrarAvisoConta('Esse apelido já existe, mas a data de nascimento não confere.');
        return;
      }
      const hash = await hashSenha(senha, existente.salt);
      if (hash !== existente.senhaHash) {
        mostrarAvisoConta('Senha incorreta para esse apelido.');
        return;
      }
      entrarNaConta(existente);
    } else {
      const salt = gerarSalt();
      const senhaHash = await hashSenha(senha, salt);
      const novaConta = {
        apelido,
        nascimento,
        salt,
        senhaHash,
        recorde: 0,
        totalGols: 0,
        partidas: 0,
        criadoEm: Date.now(),
      };
      contas[chave] = novaConta;
      if (!salvarContas(contas)) {
        mostrarAvisoConta('Não foi possível salvar a conta neste navegador.');
        return;
      }
      entrarNaConta(novaConta);
    }
  } finally {
    btnEntrar.disabled = false;
    btnEntrar.textContent = textoOriginal;
  }
}

function configurarConta() {
  if (campoNascimento) {
    const hoje = new Date();
    const isoHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    campoNascimento.max = isoHoje;
  }
  if (formConta) formConta.addEventListener('submit', aoEnviarFormulario);
  if (btnSair) btnSair.addEventListener('click', sairDaConta);
  for (const campo of [campoApelido, campoNascimento, campoSenha]) {
    if (campo) campo.addEventListener('input', limparAvisoConta);
  }
}

function criarParticula(x, y, cor) {
  const angulo = realAleatorio(0, Math.PI * 2);
  const velocidade = realAleatorio(50, 280);
  estado.particulas.push({
    x,
    y,
    vx: Math.cos(angulo) * velocidade,
    vy: Math.sin(angulo) * velocidade - 50,
    grav: realAleatorio(140, 320),
    vida: realAleatorio(0.45, 1),
    idade: 0,
    cor,
    tamanho: realAleatorio(3.5, 8),
    rot: realAleatorio(0, Math.PI * 2),
    giro: realAleatorio(-8, 8),
  });
}

function confete(x, y) {
  const cores = ['#38bdf8', '#facc15', '#22c55e', '#f472b6', '#c084fc', '#ffffff'];
  for (let i = 0; i < 40; i += 1) criarParticula(x, y, escolher(cores));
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
    onda.vida -= dt * 2.2;
    onda.raio += (onda.miss ? 42 : 100) * dt;
    if (onda.vida <= 0) estado.ondas.splice(i, 1);
  }

  estado.bannerT = Math.max(0, estado.bannerT - dt);
}

function deslocamentoLateralGoleiro(g) {
  const progresso = limitar(g.puloT / 0.55, 0, 1);
  const arco = Math.sin(progresso * Math.PI);
  return g.ladoPulo * arco * 52;
}

function chutar() {
  const m = estado.mira;
  if (!m.valida) {
    estado.arrastando = false;
    return;
  }

  const forca = m.forca;
  let velocidade = 900;
  let angulo = Math.atan2(m.dy, m.dx);
  const fora = forca.zona === 'vermelho';

  if (forca.zona === 'amarelo') {
    // Força de passe: mais fraca e mais lenta.
    velocidade = 600;
  } else if (fora) {
    // Se soltar no vermelho, a bola sai para fora pela lateral.
    velocidade = 700;
    angulo = -Math.PI / 2 + (forca.p < 0.5 ? -1.25 : 1.25);
  }

  estado.chuteFora = fora;
  estado.chuteVerde = forca.zona === 'verde';
  estado.bola.vx = Math.cos(angulo) * velocidade;
  estado.bola.vy = Math.sin(angulo) * velocidade;
  estado.bola.rot = 0;
  estado.fase = 'chute';
  estado.arrastando = false;
  estado.arrastandoCurva = false;
  estado.banner = '';
  estado.bannerT = 0;
  estado.ondas.push({ x: estado.bola.x, y: estado.bola.y, raio: BOLA_RAIO, vida: 0.5 });

  estado.goleiro.puloT = 0;
  let ladoPulo = 0;
  if (m.dy < 0) {
    const t = (GOLEIRO_Y - estado.bola.y) / m.dy;
    const alvoX = estado.bola.x + m.dx * t;
    ladoPulo = alvoX >= estado.goleiro.x ? 1 : -1;
  } else {
    ladoPulo = escolher([-1, 1]);
  }
  estado.goleiro.ladoPulo = estado.chuteVerde ? -ladoPulo : ladoPulo;
  for (let i = 0; i < 6; i += 1) {
    criarParticula(
      estado.goleiro.x + realAleatorio(-16, 16),
      estado.goleiro.y + 12,
      '#fef9c3',
    );
  }

  somChute();
}

function colidiuCirculo(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const soma = ar + br;
  return dx * dx + dy * dy <= soma * soma;
}

function resolverGol() {
  const b = estado.bola;
  b.x = limitar(b.x, GOL.x1 + 25, GOL.x2 - 25);
  b.y = GOL.fundoY + 30;
  b.vx = 0;
  b.vy = 0;
  estado.gols += 1;
  estado.cobrancas += 1;
  estado.fase = 'resultado';
  estado.tempoResultado = 1.6;
  estado.banner = 'GOOOL!';
  estado.corBanner = '#facc15';
  estado.bannerT = 1.8;
  confete(b.x, b.y);
  somGol();
  atualizarHUD();
}

function resolverBarreira(b) {
  b.vx = 0;
  b.vy = 0;
  estado.barreiras += 1;
  estado.cobrancas += 1;
  estado.fase = 'resultado';
  estado.tempoResultado = 1.5;
  estado.banner = 'BARREIRA!';
  estado.corBanner = '#fb923c';
  estado.bannerT = 1.8;
  for (let i = 0; i < 12; i += 1) criarParticula(b.x, b.y, '#f8fafc');
  somBarreira();
  atualizarHUD();
}

function resolverDefesa() {
  const b = estado.bola;
  b.vx = 0;
  b.vy = 0;
  estado.cobrancas += 1;
  estado.fase = 'resultado';
  estado.tempoResultado = 1.5;
  estado.banner = 'O GOLEIRO DEFENDEU!';
  estado.corBanner = '#38bdf8';
  estado.bannerT = 1.8;
  for (let i = 0; i < 10; i += 1) criarParticula(b.x, b.y, '#7dd3fc');
  somDefesa();
  atualizarHUD();
}

function resolverFora() {
  const b = estado.bola;
  b.vx = 0;
  b.vy = 0;
  estado.cobrancas += 1;
  estado.fase = 'resultado';
  estado.tempoResultado = 1.4;
  estado.banner = 'PRA FORA!';
  estado.corBanner = '#f87171';
  estado.bannerT = 1.7;
  somFora();
  atualizarHUD();
}

function finalizarJogo() {
  estado.fase = 'fim';
  if (estado.gols > estado.recorde) {
    estado.recorde = estado.gols;
    estado.novoRecorde = true;
  }
  if (contaAtual) {
    contaAtual.recorde = Math.max(parseInt(contaAtual.recorde, 10) || 0, estado.recorde);
    contaAtual.totalGols = (parseInt(contaAtual.totalGols, 10) || 0) + estado.gols;
    contaAtual.partidas = (parseInt(contaAtual.partidas, 10) || 0) + 1;
    salvarProgressoConta();
    atualizarPerfil();
  }
  estado.bola.vx = 0;
  estado.bola.vy = 0;
  somFim();
  atualizarHUD();
}

function atualizar(dt) {
  if (!estado.autenticado) return;
  estado.tempo += dt;
  atualizarEfeitos(dt);

  if (estado.fase === 'mira') {
    estado.goleiro.x = 480 + Math.sin(estado.tempo * 1.8) * 52;
    estado.goleiro.puloT = 0;

    estado.barraP += estado.barraDir * estado.barraVel * dt;
    if (estado.barraP >= 1) {
      estado.barraP = 1;
      estado.barraDir = -1;
    } else if (estado.barraP <= 0) {
      estado.barraP = 0;
      estado.barraDir = 1;
    }

    if (estado.arrastando) {
      encolherVerde(dt * VERDE_ENCOLHE_TEMPO);
    }
    atualizarMira();
  } else if (estado.fase === 'chute') {
    const b = estado.bola;
    estado.goleiro.puloT = Math.min(0.55, estado.goleiro.puloT + dt);

    if (!estado.chuteVerde) {
      const alvoGoleiro = limitar(b.x, 330, LARGURA - 330);
      const diferenca = alvoGoleiro - estado.goleiro.x;
      const passoGoleiro = 300 * dt;
      estado.goleiro.x += limitar(diferenca, -passoGoleiro, passoGoleiro);
    }

    b.rot += dt * 16;

    const giro = estado.chuteFora ? 0 : estado.curva * CURVA_VELOCIDADE * dt;
    if (giro !== 0) {
      const cos = Math.cos(giro);
      const sin = Math.sin(giro);
      const vx = b.vx * cos - b.vy * sin;
      const vy = b.vx * sin + b.vy * cos;
      b.vx = vx;
      b.vy = vy;
    }

    const velocidade = Math.hypot(b.vx, b.vy);
    const passos = Math.max(1, Math.ceil((velocidade * dt) / 7));
    const subDt = dt / passos;

    for (let s = 0; s < passos; s += 1) {
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      if (estado.chuteFora) {
        if (b.y <= GOL.linhaY || b.x < -40 || b.x > LARGURA + 40 || b.y > ALTURA + 40) {
          resolverFora();
          return;
        }
        continue;
      }

      for (const d of estado.parede) {
        if (colidiuCirculo(b.x, b.y, BOLA_RAIO, d.x, d.y, DEFENSOR_RAIO)) {
          resolverBarreira(b);
          return;
        }
      }

      const goleiroX = estado.goleiro.x + deslocamentoLateralGoleiro(estado.goleiro);
      if (!estado.chuteVerde && colidiuCirculo(b.x, b.y, BOLA_RAIO, goleiroX, estado.goleiro.y, GOLEIRO_RAIO)) {
        resolverDefesa();
        return;
      }

      if (b.y <= GOL.linhaY) {
        if (b.x >= GOL.x1 && b.x <= GOL.x2) {
          resolverGol();
        } else {
          resolverFora();
        }
        return;
      }

      if (b.x < -40 || b.x > LARGURA + 40 || b.y > ALTURA + 40) {
        resolverFora();
        return;
      }
    }
  } else if (estado.fase === 'resultado') {
    estado.goleiro.puloT = Math.min(0.55, estado.goleiro.puloT + dt);
    estado.tempoResultado -= dt;
    if (estado.tempoResultado <= 0) {
      if (estado.cobrancas >= TOTAL_CHUTES) {
        finalizarJogo();
      } else {
        prepararCobranca();
      }
    }
  }
}

canvas.addEventListener('pointerdown', (evento) => {
  evento.preventDefault();
  if (!estado.autenticado) return;
  initAudio();
  const p = coordenadasCanvas(evento);

  if (estado.fase === 'fim') {
    iniciarJogo();
    return;
  }
  if (estado.fase !== 'mira') return;

  const naCurva = p.x >= BARRA_CURVA.x - 10
    && p.x <= BARRA_CURVA.x + BARRA_CURVA.w + 10
    && p.y >= PAINEL_CONTROLES.y + 4
    && p.y <= PAINEL_CONTROLES.y + PAINEL_CONTROLES.h - 4;
  if (naCurva) {
    estado.arrastandoCurva = true;
    estado.arrastando = false;
    atualizarCurva(p.x);
    canvas.setPointerCapture?.(evento.pointerId);
    return;
  }

  const noPainel = p.x >= PAINEL_CONTROLES.x
    && p.x <= PAINEL_CONTROLES.x + PAINEL_CONTROLES.w
    && p.y >= PAINEL_CONTROLES.y
    && p.y <= PAINEL_CONTROLES.y + PAINEL_CONTROLES.h;
  if (noPainel) return;

  const b = estado.bola;
  if (Math.hypot(p.x - b.x, p.y - b.y) > 120) {
    estado.ondas.push({ x: p.x, y: p.y, raio: 4, vida: 0.4, miss: true });
    return;
  }

  estado.arrastando = true;
  estado.ponteiro.x = p.x;
  estado.ponteiro.y = p.y;
  atualizarMira();
  canvas.setPointerCapture?.(evento.pointerId);
}, { passive: false });

canvas.addEventListener('pointermove', (evento) => {
  if (estado.arrastandoCurva) {
    evento.preventDefault();
    const p = coordenadasCanvas(evento);
    atualizarCurva(p.x);
    return;
  }
  if (!estado.arrastando) return;
  evento.preventDefault();
  const p = coordenadasCanvas(evento);
  const movimento = Math.hypot(p.x - estado.ponteiro.x, p.y - estado.ponteiro.y);
  encolherVerde(movimento * VERDE_ENCOLHE_MOVIMENTO);
  estado.ponteiro.x = p.x;
  estado.ponteiro.y = p.y;
  atualizarMira();
}, { passive: false });

function soltarPonteiro(evento) {
  if (estado.arrastandoCurva) {
    estado.arrastandoCurva = false;
    return;
  }
  if (!estado.arrastando) return;
  if (evento) {
    const p = coordenadasCanvas(evento);
    estado.ponteiro.x = p.x;
    estado.ponteiro.y = p.y;
  }
  atualizarMira();
  if (estado.mira.valida) {
    chutar();
  } else {
    estado.arrastando = false;
  }
}

canvas.addEventListener('pointerup', (evento) => {
  evento.preventDefault();
  soltarPonteiro(evento);
}, { passive: false });

canvas.addEventListener('pointercancel', () => {
  estado.arrastando = false;
  estado.arrastandoCurva = false;
});

window.addEventListener('pointerup', (evento) => {
  if (!estado.arrastando && !estado.arrastandoCurva) return;
  soltarPonteiro(evento);
});

window.addEventListener('pointercancel', () => {
  estado.arrastando = false;
  estado.arrastandoCurva = false;
});

window.addEventListener('blur', () => {
  estado.arrastando = false;
  estado.arrastandoCurva = false;
});

window.addEventListener('keydown', (evento) => {
  if (!estado.autenticado) return;
  if (evento.code === 'Space' && estado.fase === 'fim') {
    evento.preventDefault();
    initAudio();
    iniciarJogo();
  }
});

// ===== Renderização =====
function desenharCampo(ctx) {
  const fundo = ctx.createLinearGradient(0, 0, 0, ALTURA);
  fundo.addColorStop(0, '#0b3b24');
  fundo.addColorStop(0.45, '#145a32');
  fundo.addColorStop(1, '#0f4d2a');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  // Faixas de grama
  const faixas = 12;
  for (let i = 1; i < faixas; i += 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect((LARGURA / faixas) * i, 0, LARGURA / faixas, ALTURA);
  }

  // Arquibancada atrás do gol
  const ceu = ctx.createLinearGradient(0, 0, 0, GOL.fundoY);
  ceu.addColorStop(0, '#050b17');
  ceu.addColorStop(1, '#0b1c33');
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, LARGURA, GOL.fundoY);

  const coresTorcida = ['#f8fafc', '#facc15', '#38bdf8', '#f87171', '#a3e635', '#c084fc'];
  for (let i = 0; i < 170; i += 1) {
    ctx.fillStyle = coresTorcida[i % coresTorcida.length];
    ctx.globalAlpha = 0.35 + (i % 3) * 0.12;
    ctx.fillRect((i * 67 + (i % 5) * 13) % LARGURA, 4 + ((i * 37) % 24), 3, 3);
  }
  ctx.globalAlpha = 1;

  // Rede do gol
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(GOL.x1, GOL.fundoY, GOL.x2 - GOL.x1, GOL.linhaY - GOL.fundoY);
  ctx.strokeStyle = 'rgba(226,232,240,0.22)';
  ctx.lineWidth = 1;
  for (let x = GOL.x1 + 18; x < GOL.x2; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, GOL.fundoY);
    ctx.lineTo(x, GOL.linhaY);
    ctx.stroke();
  }
  for (let y = GOL.fundoY + 12; y < GOL.linhaY; y += 16) {
    ctx.beginPath();
    ctx.moveTo(GOL.x1, y);
    ctx.lineTo(GOL.x2, y);
    ctx.stroke();
  }

  // Linhas do campo
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GOL.linhaY);
  ctx.lineTo(LARGURA, GOL.linhaY);
  ctx.stroke();
  ctx.strokeRect(170, GOL.linhaY, 620, 245);
  ctx.strokeRect(330, GOL.linhaY, 300, 105);

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.arc(480, 235, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(480, 235, 78, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  // Moldura do gol
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(GOL.x1, GOL.linhaY);
  ctx.lineTo(GOL.x1, GOL.fundoY);
  ctx.lineTo(GOL.x2, GOL.fundoY);
  ctx.lineTo(GOL.x2, GOL.linhaY);
  ctx.stroke();

  // Marca da falta
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(estado.bolaInicio.x, estado.bolaInicio.y, 24, 0, Math.PI * 2);
  ctx.stroke();
}

function desenharOndas(ctx) {
  for (const onda of estado.ondas) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, onda.vida) * 0.75;
    ctx.strokeStyle = onda.miss ? '#94a3b8' : '#fde047';
    ctx.lineWidth = onda.miss ? 2 : 4;
    ctx.beginPath();
    ctx.arc(onda.x, onda.y, onda.raio, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function desenharDefensores(ctx) {
  for (let i = 0; i < estado.parede.length; i += 1) {
    const d = estado.parede[i];
    const balanco = Math.sin(estado.tempo * 2.6 + d.fase) * 1.2;
    ctx.save();
    ctx.translate(d.x, d.y + balanco);

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Corpo / camisa
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, DEFENSOR_RAIO, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12, -0.8 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Cabeça
    ctx.fillStyle = '#f2c6a0';
    ctx.strokeStyle = '#7c4a2d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -3, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2f1b0e';
    ctx.beginPath();
    ctx.arc(0, -4, 7, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function desenharGoleiro(ctx) {
  const g = estado.goleiro;
  const emJogo = estado.fase === 'chute' || estado.fase === 'resultado';
  const progresso = emJogo ? limitar(g.puloT / 0.55, 0, 1) : 0;
  const arco = Math.sin(progresso * Math.PI);
  const altura = arco * 16;
  const escala = 1 + arco * 0.2;
  const inclinacao = g.ladoPulo * arco * 1.15;
  const deslocX = g.x + deslocamentoLateralGoleiro(g);

  // Sombra no chão
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.28 - arco * 0.12})`;
  ctx.beginPath();
  ctx.ellipse(
    g.x + g.ladoPulo * arco * 44,
    g.y + 12,
    26 * (1 - arco * 0.25),
    10 * (1 - arco * 0.25),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  // Rastro do pulo para o lado
  if (arco > 0.05) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.32 * arco})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const dirRastro = -g.ladoPulo;
    for (let i = 0; i < 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(g.x + dirRastro * (24 + i * 11), g.y - 12 - i * 8);
      ctx.lineTo(g.x + dirRastro * (56 + i * 14), g.y - 16 - i * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(deslocX, g.y - altura);
  ctx.rotate(inclinacao);
  ctx.scale(escala, escala);

  // Braços abertos (mais esticados durante o pulo)
  const braco = 31 + arco * 12;
  const luva = 34 + arco * 13;
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-17, -2);
  ctx.lineTo(-braco, -8);
  ctx.moveTo(17, -2);
  ctx.lineTo(braco, -8);
  ctx.stroke();

  // Luvas
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(lado * luva, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Corpo
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15,23,42,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Cabeça
  ctx.fillStyle = '#f2c6a0';
  ctx.strokeStyle = '#7c4a2d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2f1b0e';
  ctx.beginPath();
  ctx.arc(0, -4, 7, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function simularTrajetoria(dx, dy, velocidade, curva) {
  const b = estado.bola;
  let x = b.x;
  let y = b.y;
  const angulo = Math.atan2(dy, dx);
  let vx = Math.cos(angulo) * velocidade;
  let vy = Math.sin(angulo) * velocidade;
  const pontos = [{ x, y }];
  const dt = 1 / 120;

  for (let i = 0; i < 480; i += 1) {
    const giro = curva * CURVA_VELOCIDADE * dt;
    const cos = Math.cos(giro);
    const sin = Math.sin(giro);
    const nvx = vx * cos - vy * sin;
    const nvy = vx * sin + vy * cos;
    vx = nvx;
    vy = nvy;
    x += vx * dt;
    y += vy * dt;
    pontos.push({ x, y });
    if (y <= GOL.linhaY) break;
    if (x < 0 || x > LARGURA || y > ALTURA) break;
  }
  return pontos;
}

function desenharMira(ctx) {
  const b = estado.bola;

  if (estado.fase === 'mira' && !estado.arrastando) {
    const pulso = 0.5 + 0.3 * Math.sin(estado.tempo * 4);
    ctx.save();
    ctx.strokeStyle = `rgba(253,224,71,${pulso})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BOLA_RAIO + 11 + Math.sin(estado.tempo * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    if (estado.cobrancas === 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Arraste a bola e solte no verde ↑', b.x, b.y - 42);
    }
    ctx.restore();
  }

  if (estado.fase !== 'mira' || !estado.arrastando) return;

  const m = estado.mira;
  ctx.save();

  if (!m.valida) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(estado.ponteiro.x, estado.ponteiro.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Arraste para cima ↑', estado.ponteiro.x, estado.ponteiro.y + 38);
    ctx.restore();
    return;
  }

  const cor = m.forca.zona === 'vermelho'
    ? '#f87171'
    : (m.forca.zona === 'amarelo' ? '#fbbf24' : '#fde047');
  const pontos = simularTrajetoria(m.dx, m.dy, 900, estado.curva);

  // Linha pontilhada da mira (acompanha a curva)
  ctx.strokeStyle = cor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.setLineDash([10, 13]);
  ctx.lineDashOffset = -(estado.tempo * 75) % 23;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(pontos[0].x, pontos[0].y);
  for (let i = 1; i < pontos.length; i += 1) {
    ctx.lineTo(pontos[i].x, pontos[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Pontinhos ao longo da trajetória
  ctx.fillStyle = cor;
  let percorrido = 0;
  for (let i = 1; i < pontos.length; i += 1) {
    const dxp = pontos[i].x - pontos[i - 1].x;
    const dyp = pontos[i].y - pontos[i - 1].y;
    percorrido += Math.hypot(dxp, dyp);
    if (percorrido >= 42) {
      percorrido = 0;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(pontos[i].x, pontos[i].y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const fim = pontos[pontos.length - 1];

  // Alvo
  ctx.globalAlpha = 1;
  ctx.strokeStyle = cor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fim.x, fim.y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fim.x - 18, fim.y);
  ctx.lineTo(fim.x + 18, fim.y);
  ctx.moveTo(fim.x, fim.y - 18);
  ctx.lineTo(fim.x, fim.y + 18);
  ctx.stroke();

  // Marcador do dedo / mouse
  ctx.fillStyle = 'rgba(253,224,71,0.22)';
  ctx.beginPath();
  ctx.arc(estado.ponteiro.x, estado.ponteiro.y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,224,71,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(estado.ponteiro.x, estado.ponteiro.y, 22, 0, Math.PI * 2);
  ctx.stroke();

  // Anel de força ao redor da bola
  const forca = limitar(m.forca.p, 0, 1);
  ctx.strokeStyle = m.forca.cor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BOLA_RAIO + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * forca);
  ctx.stroke();

  ctx.restore();
}

function desenharBola(ctx) {
  const b = estado.bola;
  const raio = BOLA_RAIO;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 6, raio * 0.95, raio * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(b.x, b.y);
  ctx.rotate(b.rot);

  const gradiente = ctx.createRadialGradient(
    -raio * 0.35,
    -raio * 0.4,
    1,
    0,
    0,
    raio,
  );
  gradiente.addColorStop(0, '#ffffff');
  gradiente.addColorStop(0.7, '#e5e7eb');
  gradiente.addColorStop(1, '#9ca3af');
  ctx.fillStyle = gradiente;
  ctx.beginPath();
  ctx.arc(0, 0, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  const pentagono = (cx, cy, r, giro = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = giro + (Math.PI * 2 * i) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const raioCentro = raio * 0.3;
  const raioExterno = raio * 0.24;
  pentagono(0, 0, raioCentro);
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
    pentagono(Math.cos(a) * raio * 0.72, Math.sin(a) * raio * 0.72, raioExterno, a);
  }

  ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * raioCentro, Math.sin(a) * raioCentro);
    ctx.lineTo(Math.cos(a) * raio * 0.55, Math.sin(a) * raio * 0.55);
    ctx.stroke();
  }

  ctx.restore();
}

function desenharParticulas(ctx) {
  for (const p of estado.particulas) {
    ctx.save();
    ctx.globalAlpha = limitar(1 - p.idade / p.vida, 0, 1);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.cor;
    ctx.fillRect(-p.tamanho / 2, -p.tamanho / 2, p.tamanho, p.tamanho * 0.6);
    ctx.restore();
  }
}

function retanguloArredondado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function desenharBarraForca(ctx) {
  const px = PAINEL_CONTROLES.x;
  const py = PAINEL_CONTROLES.y;
  const pw = PAINEL_CONTROLES.w;
  const ph = PAINEL_CONTROLES.h;
  const fx = BARRA_FORCA.x;
  const fy = BARRA_FORCA.y;
  const fw = BARRA_FORCA.w;
  const fh = BARRA_FORCA.h;
  const cx = BARRA_CURVA.x;
  const cy = BARRA_CURVA.y;
  const cw = BARRA_CURVA.w;
  const ch = BARRA_CURVA.h;
  const forca = estado.mira.forca;

  ctx.save();

  // Painel
  retanguloArredondado(ctx, px, py, pw, ph, 14);
  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Divisória entre força e curva
  const divX = (fx + fw + cx) / 2;
  ctx.strokeStyle = 'rgba(148,163,184,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(divX, py + 10);
  ctx.lineTo(divX, py + ph - 10);
  ctx.stroke();

  // Rótulos
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('FORÇA', fx, py + 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = forca.cor;
  ctx.fillText(forca.rotulo, fx + fw, py + 14);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('CURVA', cx, py + 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = estado.curva < -0.08
    ? '#7dd3fc'
    : (estado.curva > 0.08 ? '#fdba74' : '#e2e8f0');
  ctx.fillText(rotuloCurva(estado.curva), cx + cw, py + 14);

  // ===== Barra de força =====
  retanguloArredondado(ctx, fx, fy, fw, fh, 7);
  ctx.fillStyle = 'rgba(15,23,42,0.9)';
  ctx.fill();

  const verdeInicio = 0.5 - estado.verdeMeiaLargura;
  const verdeFim = 0.5 + estado.verdeMeiaLargura;
  const segmentos = [
    [0, 0.25, '#ef4444'],
    [0.25, verdeInicio, '#facc15'],
    [verdeInicio, verdeFim, '#22c55e'],
    [verdeFim, 0.75, '#facc15'],
    [0.75, 1, '#ef4444'],
  ];
  ctx.save();
  retanguloArredondado(ctx, fx, fy, fw, fh, 7);
  ctx.clip();
  for (const [a, b, cor] of segmentos) {
    ctx.fillStyle = cor;
    ctx.globalAlpha = 0.86;
    ctx.fillRect(fx + a * fw, fy, (b - a) * fw, fh);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(2,6,23,0.55)';
  ctx.lineWidth = 1.5;
  for (const corte of [0.25, verdeInicio, verdeFim, 0.75]) {
    const corteX = fx + corte * fw;
    ctx.beginPath();
    ctx.moveTo(corteX, fy);
    ctx.lineTo(corteX, fy + fh);
    ctx.stroke();
  }
  ctx.restore();

  retanguloArredondado(ctx, fx, fy, fw, fh, 7);
  ctx.strokeStyle = 'rgba(226,232,240,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const mx = fx + limitar(forca.p, 0, 1) * fw;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = 'rgba(2,6,23,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx, fy - 2);
  ctx.lineTo(mx - 7, fy - 12);
  ctx.lineTo(mx + 7, fy - 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(mx - 2, fy - 2, 4, fh + 4);

  // ===== Barra de curva =====
  retanguloArredondado(ctx, cx, cy, cw, ch, 7);
  ctx.fillStyle = 'rgba(15,23,42,0.9)';
  ctx.fill();

  const gradienteCurva = ctx.createLinearGradient(cx, 0, cx + cw, 0);
  gradienteCurva.addColorStop(0, '#0ea5e9');
  gradienteCurva.addColorStop(0.5, '#64748b');
  gradienteCurva.addColorStop(1, '#f97316');
  ctx.save();
  retanguloArredondado(ctx, cx, cy, cw, ch, 7);
  ctx.clip();
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = gradienteCurva;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + cw / 2, cy);
  ctx.lineTo(cx + cw / 2, cy + ch);
  ctx.stroke();
  ctx.restore();

  retanguloArredondado(ctx, cx, cy, cw, ch, 7);
  ctx.strokeStyle = 'rgba(226,232,240,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const kx = cx + ((estado.curva + 1) / 2) * cw;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = 'rgba(2,6,23,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(kx, cy + ch / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(kx, cy + ch / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function desenharBanner(ctx) {
  if (!estado.banner || estado.bannerT <= 0) return;
  const alpha = limitar(estado.bannerT / 0.4, 0, 1);
  const escala = 1 + Math.max(0, estado.bannerT - 1.55) * 0.8;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(LARGURA / 2, 205);
  ctx.scale(escala, escala);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 50px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(2,6,23,0.82)';
  ctx.lineJoin = 'round';
  ctx.strokeText(estado.banner, 0, 0);
  ctx.fillStyle = estado.corBanner;
  ctx.fillText(estado.banner, 0, 0);
  ctx.restore();
}

function desenharFim(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,7,18,0.74)';
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 50px system-ui, sans-serif';
  ctx.fillText('FIM DE JOGO', LARGURA / 2, 225);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const textoGols = estado.gols === 1 ? 'gol' : 'gols';
  ctx.fillText(`Você marcou ${estado.gols} ${textoGols} em ${TOTAL_CHUTES} faltas`, LARGURA / 2, 282);

  ctx.fillStyle = '#c9d8ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  const textoRecorde = estado.recorde === 1 ? 'gol' : 'gols';
  ctx.fillText(`Recorde: ${estado.recorde} ${textoRecorde}`, LARGURA / 2, 322);

  if (estado.novoRecorde) {
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('🏆 NOVO RECORDE!', LARGURA / 2, 358);
  }

  if (contaAtual) {
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(
      `Progresso salvo no apelido ${contaAtual.apelido} · ${contaAtual.partidas || 0} partidas · ${contaAtual.totalGols || 0} gols`,
      LARGURA / 2,
      392,
    );
  }

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Toque na tela para cobrar outra falta', LARGURA / 2, 434);
  ctx.restore();
}

function desenhar(ctx) {
  desenharCampo(ctx);
  desenharOndas(ctx);
  desenharDefensores(ctx);
  desenharGoleiro(ctx);
  desenharMira(ctx);
  desenharBola(ctx);
  desenharParticulas(ctx);
  desenharBarraForca(ctx);
  desenharBanner(ctx);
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

configurarConta();
if (!restaurarSessao()) {
  mostrarTelaConta();
}

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

motor.iniciar();
