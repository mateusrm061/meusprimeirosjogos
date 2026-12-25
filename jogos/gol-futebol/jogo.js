import {
  criarMotor,
  criarEntrada,
  realAleatorio,
  escolher,
  limitar,
} from '../../biblioteca/index.js';
import { contaAtiva, atualizarConta } from '../../biblioteca/contas.js';

const LARGURA = 960;
const ALTURA = 600;
const DURACAO = 90;
const RECOMPENSA_VITORIA = 30;
const CHAVE_REAL_MADRID = 'gol_real_madrid';
const PRECO_REAL_MADRID = 350;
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
  nomeNos: document.querySelector('#nomeNos'),
  nomeEles: document.querySelector('#nomeEles'),
  catalogo: document.querySelector('#catalogo'),
  tituloCatalogo: document.querySelector('#titulo-catalogo'),
  descricaoCatalogo: document.querySelector('#descricao-catalogo'),
  passo1: document.querySelector('#passo-1'),
  passo2: document.querySelector('#passo-2'),
  listaTimes: document.querySelector('#lista-times'),
  resumoConfronto: document.querySelector('#resumo-confronto'),
  btnVoltar: document.querySelector('#btn-voltar'),
  btnEntrar: document.querySelector('#btn-entrar'),
  listaModos: document.querySelector('#lista-modos'),
  painelOnline: document.querySelector('#painel-online'),
  btnCriarSala: document.querySelector('#btn-criar-sala'),
  btnEntrarSala: document.querySelector('#btn-entrar-sala'),
  onlineCodigoInput: document.querySelector('#online-codigo'),
  onlineCodigoSala: document.querySelector('#online-codigo-sala'),
  onlineStatus: document.querySelector('#online-status'),
  onlineOpcoes: document.querySelector('#online-opcoes'),
  onlineConvite: document.querySelector('#online-convite'),
  onlineConviteTexto: document.querySelector('#online-convite-texto'),
  btnAceitarConvite: document.querySelector('#btn-aceitar-convite'),
  btnRecusarConvite: document.querySelector('#btn-recusar-convite'),
  passo0: document.querySelector('#passo-0'),
  passos: document.querySelector('.passos'),
  ajuda: document.querySelector('#ajuda'),
};

const TIME_SELECIONADO_KEY = 'gol_futebol_time';
const ADVERSARIO_SELECIONADO_KEY = 'gol_futebol_adversario';

const TIMES = [
  {
    id: 'brasil',
    nome: 'Brasil',
    tipo: 'Seleção',
    rival: 'argentina',
    confronto: 'Clássico das Américas',
    padrao: 'liso',
    camisa: '#facc15',
    camisa2: '#16a34a',
    detalhe: '#16a34a',
    calcao: '#1d4ed8',
    meiao: '#f8fafc',
    chuteira: '#111827',
    cor: '#fde047',
  },
  {
    id: 'argentina',
    nome: 'Argentina',
    tipo: 'Seleção',
    rival: 'brasil',
    confronto: 'Clássico das Américas',
    padrao: 'vertical',
    camisa: '#f8fafc',
    camisa2: '#38bdf8',
    detalhe: '#0f172a',
    calcao: '#0f172a',
    meiao: '#f8fafc',
    chuteira: '#111827',
    cor: '#7dd3fc',
  },
  {
    id: 'flamengo',
    nome: 'Flamengo',
    tipo: 'Clube',
    rival: 'palmeiras',
    confronto: 'Clássico nacional',
    padrao: 'horizontal',
    camisa: '#dc2626',
    camisa2: '#111827',
    detalhe: '#111827',
    calcao: '#f8fafc',
    meiao: '#111827',
    chuteira: '#111827',
    cor: '#f87171',
  },
  {
    id: 'palmeiras',
    nome: 'Palmeiras',
    tipo: 'Clube',
    rival: 'flamengo',
    confronto: 'Clássico nacional',
    padrao: 'liso',
    camisa: '#16a34a',
    camisa2: '#f8fafc',
    detalhe: '#f8fafc',
    calcao: '#f8fafc',
    meiao: '#16a34a',
    chuteira: '#111827',
    cor: '#4ade80',
  },
  {
    id: 'portugal',
    nome: 'Portugal',
    tipo: 'Seleção',
    rival: 'espanha',
    confronto: 'Duelo ibérico',
    padrao: 'liso',
    camisa: '#dc2626',
    camisa2: '#166534',
    detalhe: '#16a34a',
    calcao: '#166534',
    meiao: '#dc2626',
    chuteira: '#111827',
    cor: '#f87171',
  },
  {
    id: 'espanha',
    nome: 'Espanha',
    tipo: 'Seleção',
    rival: 'portugal',
    confronto: 'Duelo ibérico',
    padrao: 'liso',
    camisa: '#dc2626',
    camisa2: '#facc15',
    detalhe: '#facc15',
    calcao: '#1e3a8a',
    meiao: '#1e3a8a',
    chuteira: '#111827',
    cor: '#fbbf24',
  },
  {
    id: 'real-madrid',
    nome: 'Real Madrid',
    tipo: 'Clube',
    rival: 'espanha',
    confronto: 'Duelo espanhol',
    padrao: 'liso',
    camisa: '#f8fafc',
    camisa2: '#facc15',
    detalhe: '#facc15',
    calcao: '#f8fafc',
    meiao: '#f8fafc',
    chuteira: '#111827',
    cor: '#fde047',
    requerItem: CHAVE_REAL_MADRID,
    bonusVelocidade: 1.25,
  },
];

function obterTime(id) {
  return TIMES.find((time) => time.id === id) || TIMES[0];
}

function timeLiberado(time) {
  if (!time || !time.requerItem) return true;
  try {
    return localStorage.getItem(time.requerItem) === '1';
  } catch {
    return false;
  }
}

function multiplicadorVelocidadeJogador(p) {
  const bonus = p && p.selecao ? p.selecao.bonusVelocidade : 0;
  return bonus && bonus > 0 ? bonus : 1;
}

function carregarTimeSelecionado() {
  try {
    const salvo = localStorage.getItem(TIME_SELECIONADO_KEY);
    if (salvo) {
      const time = TIMES.find((t) => t.id === salvo);
      if (time && timeLiberado(time)) return salvo;
    }
  } catch {
    // localStorage indisponível
  }
  return 'brasil';
}

function carregarAdversarioSelecionado(timeId) {
  const time = obterTime(timeId);
  const rivalPadrao = obterTime(time.rival).id === time.id
    ? (TIMES.find((t) => t.id !== time.id) || TIMES[0]).id
    : time.rival;
  try {
    const salvo = localStorage.getItem(ADVERSARIO_SELECIONADO_KEY);
    if (salvo && salvo !== timeId) {
      const adversario = TIMES.find((t) => t.id === salvo);
      if (adversario && timeLiberado(adversario)) return salvo;
    }
  } catch {
    // localStorage indisponível
  }
  return rivalPadrao;
}

let timeSelecionadoId = carregarTimeSelecionado();
let timeAdversarioId = carregarAdversarioSelecionado(timeSelecionadoId);

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });
const comandos = { joystickX: 0, joystickY: 0, joystick2X: 0, joystick2Y: 0 };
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
  catalogoAberto: true,
  passoCatalogo: 1,
  timeNosId: timeSelecionadoId,
  timeElesId: timeAdversarioId,
  tempo: DURACAO,
  pontos: [0, 0],
  moedasGanhas: 0,
  avisoTime: '',
  comemorando: 0,
  ultimoGol: null,
  jogadores: [],
  jogadorHumano: null,
  jogadorHumano2: null,
  modoJogo: 'sozinho', // sozinho | local | distancia
  papelOnline: null, // host | guest
  onlineAnfitriao: false,
  recompensaOnlineDada: false,
  online: {
    peer: null,
    conn: null,
    codigo: '',
    envioT: 0,
    remoteDx: 0,
    remoteDy: 0,
    conectado: false,
    status: '',
    convitePendente: false,
    conviteAceito: false,
    conviteRecusado: false,
  },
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
  const timeNos = obterTime(estado.timeNosId);
  const timeEles = obterTime(estado.timeElesId);
  if (els.nomeNos) els.nomeNos.textContent = timeNos.nome;
  if (els.nomeEles) els.nomeEles.textContent = timeEles.nome;
  if (els.nomeNos && els.nomeNos.parentElement) {
    els.nomeNos.parentElement.style.setProperty('--cor-time', timeNos.cor);
  }
  if (els.nomeEles && els.nomeEles.parentElement) {
    els.nomeEles.parentElement.style.setProperty('--cor-time', timeEles.cor);
  }
  if (els.nos) els.nos.textContent = String(estado.pontos[0]);
  if (els.eles) els.eles.textContent = String(estado.pontos[1]);
  if (els.tempo) els.tempo.textContent = String(Math.max(0, Math.ceil(estado.tempo)));
}

function criarJogadores() {
  const selecaoNos = obterTime(estado.timeNosId);
  const selecaoEles = obterTime(estado.timeElesId);
  const base = [
    { time: 0, papel: 'goleiro', x: 74, y: 300, numero: 1, selecao: selecaoNos },
    { time: 0, papel: 'linha', x: 250, y: 170, numero: 7, selecao: selecaoNos },
    { time: 0, papel: 'jogador', x: 300, y: 300, numero: 10, selecao: selecaoNos },
    { time: 1, papel: 'goleiro', x: 886, y: 300, numero: 1, selecao: selecaoEles },
    { time: 1, papel: 'linha', x: 710, y: 430, numero: 9, selecao: selecaoEles },
    { time: 1, papel: 'jogador', x: 660, y: 300, numero: 11, selecao: selecaoEles },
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
  estado.jogadorHumano = estado.jogadores.find((j) => j.time === 0 && j.papel === 'jogador')
    || estado.jogadores.find((j) => j.papel === 'jogador');
  estado.jogadorHumano2 = estado.modoJogo !== 'sozinho'
    ? estado.jogadores.find((j) => j.time === 1 && j.papel === 'jogador')
    : null;
  estado.bola = criarBola();
  estado.comemorando = 0;
  estado.bolaParadaT = 0;
  estado.bolaAncoraX = estado.bola.x;
  estado.bolaAncoraY = estado.bola.y;
}

function iniciarJogo() {
  initAudio();
  let time = obterTime(timeSelecionadoId);
  if (!timeLiberado(time)) time = obterTime('brasil');
  let adversario = obterTime(timeAdversarioId);
  if (!timeLiberado(adversario) || adversario.id === time.id) {
    adversario = obterTime(time.rival).id === time.id
      ? (TIMES.find((t) => t.id !== time.id && timeLiberado(t)) || TIMES[0])
      : obterTime(time.rival);
  }
  estado.timeNosId = time.id;
  estado.timeElesId = adversario.id === time.id ? obterTime('brasil').id : adversario.id;
  estado.avisoTime = '';
  estado.catalogoAberto = false;
  document.body.classList.toggle('modo-local', estado.modoJogo === 'local');
  if (els.catalogo && document.activeElement instanceof HTMLElement
    && els.catalogo.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  if (els.catalogo) els.catalogo.hidden = true;
  document.body.classList.remove('catalogo-aberto');
  estado.rodando = true;
  estado.acabou = false;
  estado.recompensaOnlineDada = false;
  estado.moedasGanhas = 0;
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
  atualizarAjudaModo();
  atualizarHUD();
}

function darMoedasVitoria(quantidade) {
  try {
    const conta = contaAtiva();
    if (!conta) return false;
    const total = Math.max(0, parseInt(conta.moedas, 10) || 0) + quantidade;
    conta.moedas = total;
    atualizarConta(conta);
    try {
      localStorage.setItem('alexkid_moedas_acumuladas', String(total));
    } catch (e) {
      // sem localStorage
    }
    return true;
  } catch (e) {
    return false;
  }
}

function finalizarJogo() {
  if (estado.acabou) return;
  estado.rodando = false;
  estado.acabou = true;
  estado.comemorando = 0;
  estado.bannerT = 0;
  estado.moedasGanhas = 0;
  const [nos, eles] = estado.pontos;
  if (nos > eles && darMoedasVitoria(RECOMPENSA_VITORIA)) {
    estado.moedasGanhas = RECOMPENSA_VITORIA;
  }
  somFim();
  atualizarHUD();
}

function criarKitSvg(time) {
  const idPadrao = `kit-padrao-${time.id}`;
  let defs = '';
  let preenchimentoCamisa = time.camisa;

  if (time.padrao === 'vertical') {
    defs = `
      <pattern id="${idPadrao}" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="${time.camisa}" />
        <rect width="6" height="12" fill="${time.camisa2}" />
      </pattern>`;
    preenchimentoCamisa = `url(#${idPadrao})`;
  } else if (time.padrao === 'horizontal') {
    defs = `
      <pattern id="${idPadrao}" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="${time.camisa}" />
        <rect y="6" width="12" height="6" fill="${time.camisa2}" />
      </pattern>`;
    preenchimentoCamisa = `url(#${idPadrao})`;
  }

  return `
    <svg viewBox="0 0 80 88" role="presentation" focusable="false">
      <defs>${defs}</defs>
      <path
        d="M25 11 L13 17 L4 34 L16 42 L22 34 L22 59 L58 59 L58 34 L64 42 L76 34 L67 17 L55 11 Q40 20 25 11 Z"
        fill="${preenchimentoCamisa}"
        stroke="#0f172a"
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <path d="M29 12 Q40 22 51 12" fill="none" stroke="${time.detalhe}" stroke-width="4" stroke-linecap="round" />
      <path d="M6 32 L17 40" fill="none" stroke="${time.detalhe}" stroke-width="4" stroke-linecap="round" />
      <path d="M74 32 L63 40" fill="none" stroke="${time.detalhe}" stroke-width="4" stroke-linecap="round" />
      <path
        d="M23 58 H57 L55 76 H44 L40 66 L36 76 H25 Z"
        fill="${time.calcao}"
        stroke="#0f172a"
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <rect x="27" y="75" width="9" height="10" rx="2.5" fill="${time.meiao}" stroke="#0f172a" stroke-width="2" />
      <rect x="44" y="75" width="9" height="10" rx="2.5" fill="${time.meiao}" stroke="#0f172a" stroke-width="2" />
    </svg>`;
}

function montarCatalogo() {
  if (!els.listaTimes) return;
  const passo = estado.passoCatalogo;
  if (passo !== 1 && passo !== 2) {
    els.listaTimes.innerHTML = '';
    return;
  }
  els.listaTimes.innerHTML = '';
  const times = passo === 1
    ? TIMES
    : TIMES.filter((time) => time.id !== timeSelecionadoId);
  const selecionadoId = passo === 1 ? timeSelecionadoId : timeAdversarioId;
  const rotuloLista = passo === 1
    ? 'Times disponíveis para você'
    : 'Times disponíveis como adversário';
  els.listaTimes.setAttribute('aria-label', rotuloLista);
  for (const time of times) {
    const liberado = timeLiberado(time);
    const cartao = document.createElement('button');
    cartao.type = 'button';
    cartao.className = 'time-card';
    cartao.dataset.time = time.id;
    cartao.style.setProperty('--time-cor', time.cor);
    const ativo = liberado && time.id === selecionadoId;
    cartao.classList.toggle('ativa', ativo);
    cartao.classList.toggle('bloqueado', !liberado);
    cartao.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    if (!liberado) {
      cartao.setAttribute('aria-disabled', 'true');
      cartao.title = `Compre o ${time.nome} na Lojinha do portal por ${PRECO_REAL_MADRID} moedas.`;
    }

    const kit = document.createElement('span');
    kit.className = 'time-kit';
    kit.setAttribute('aria-hidden', 'true');
    kit.innerHTML = criarKitSvg(time);

    const nome = document.createElement('span');
    nome.className = 'time-nome';
    nome.textContent = time.nome;

    const tipo = document.createElement('span');
    tipo.className = 'time-tipo';
    if (!liberado) {
      tipo.textContent = `🔒 Lojinha · ${PRECO_REAL_MADRID} 🪙`;
    } else if (time.bonusVelocidade) {
      tipo.textContent = `${time.tipo} · ⚡ rápido`;
    } else {
      tipo.textContent = time.tipo;
    }

    cartao.append(kit, nome, tipo);
    cartao.addEventListener('click', () => selecionarTime(time.id));
    els.listaTimes.append(cartao);
  }
}

function atualizarCatalogo() {
  const passo = estado.passoCatalogo;
  const emModo = passo === 0;
  const online = passo === 3;

  if (els.listaModos) {
    els.listaModos.hidden = !emModo;
    for (const card of els.listaModos.querySelectorAll('.modo-card')) {
      const ativo = card.dataset.modo === estado.modoJogo;
      card.classList.toggle('ativo', ativo);
      card.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    }
  }
  if (els.listaTimes) els.listaTimes.hidden = emModo || online;
  if (els.painelOnline) els.painelOnline.hidden = !online;
  if (els.passos) els.passos.hidden = emModo || online;

  if (els.tituloCatalogo) {
    if (passo === 0) {
      els.tituloCatalogo.textContent = 'Escolha o modo de jogo';
    } else if (passo === 1) {
      els.tituloCatalogo.textContent = estado.modoJogo === 'local'
        ? 'Escolha o time do jogador 1'
        : (estado.modoJogo === 'distancia' ? 'Escolha o seu time' : 'Escolha seu time');
    } else if (passo === 2) {
      els.tituloCatalogo.textContent = estado.modoJogo === 'local'
        ? 'Escolha o time do jogador 2'
        : (estado.modoJogo === 'distancia'
          ? 'Escolha o time do seu amigo'
          : 'Escolha o adversário');
    } else {
      els.tituloCatalogo.textContent = 'Jogar com amigo à distância';
    }
  }

  if (els.descricaoCatalogo) {
    if (passo === 0) {
      els.descricaoCatalogo.textContent = 'Escolha se quer jogar sozinho, com a pessoa do seu lado ou com um amigo à distância.';
    } else if (passo === 1) {
      els.descricaoCatalogo.textContent = estado.modoJogo === 'local'
        ? 'Jogador 1 — escolha o time que vai comandar com WASD + Espaço.'
        : 'Parte 1 — escolha o time que você vai comandar.';
    } else if (passo === 2) {
      els.descricaoCatalogo.textContent = estado.modoJogo === 'local'
        ? 'Jogador 2 — escolha o time que vai comandar com as setas + Enter.'
        : (estado.modoJogo === 'distancia'
          ? 'Escolha o time que o seu amigo vai comandar à distância.'
          : 'Parte 2 — escolha contra quem você vai jogar.');
    } else {
      els.descricaoCatalogo.textContent = 'Crie uma sala e passe o código para seu amigo ou entre com o código que ele mandou.';
    }
  }

  if (els.passo0) {
    els.passo0.classList.toggle('ativo', emModo);
    els.passo0.classList.toggle('concluido', passo === 1 || passo === 2 || online);
  }
  if (els.passo1) {
    els.passo1.classList.toggle('ativo', passo === 1);
    els.passo1.classList.toggle('concluido', passo === 2 || online);
  }
  if (els.passo2) {
    els.passo2.classList.toggle('ativo', passo === 2);
    els.passo2.classList.remove('concluido');
  }

  if (els.listaTimes && (passo === 1 || passo === 2)) {
    const selecionadoId = passo === 1 ? timeSelecionadoId : timeAdversarioId;
    for (const cartao of els.listaTimes.querySelectorAll('.time-card')) {
      const ativo = cartao.dataset.time === selecionadoId;
      cartao.classList.toggle('ativa', ativo);
      cartao.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    }
  }

  const time = obterTime(timeSelecionadoId);
  const adversario = obterTime(timeAdversarioId);
  if (els.resumoConfronto) {
    if (estado.avisoTime && (passo === 1 || passo === 2)) {
      els.resumoConfronto.textContent = estado.avisoTime;
    } else if (passo === 0) {
      const nomes = {
        sozinho: 'Jogar sozinho',
        local: 'Jogar com a pessoa do seu lado',
        distancia: 'Jogar com a pessoa à distância do seu amigo',
      };
      els.resumoConfronto.textContent = `Modo escolhido: ${nomes[estado.modoJogo]}`;
    } else if (passo === 1) {
      els.resumoConfronto.textContent = estado.modoJogo === 'local'
        ? `Jogador 1: ${time.nome}`
        : (estado.modoJogo === 'distancia'
          ? `Seu time: ${time.nome}`
          : `Time escolhido: ${time.nome} · ${time.tipo}`);
    } else if (passo === 2) {
      if (estado.modoJogo === 'local') {
        els.resumoConfronto.textContent = `Jogador 1: ${time.nome} × Jogador 2: ${adversario.nome}`;
      } else if (estado.modoJogo === 'distancia') {
        els.resumoConfronto.textContent = `Você: ${time.nome} × Amigo: ${adversario.nome}`;
      } else {
        els.resumoConfronto.textContent = `Você comanda ${time.nome} contra ${adversario.nome}`;
      }
    } else {
      els.resumoConfronto.textContent = estado.online.status || '';
    }
  }

  if (els.btnVoltar) els.btnVoltar.hidden = passo === 0;
  if (els.btnEntrar) {
    els.btnEntrar.hidden = online;
    if (!online) {
      if (passo === 0) {
        els.btnEntrar.textContent = 'Escolher times →';
      } else if (passo === 1) {
        els.btnEntrar.textContent = 'Continuar →';
      } else {
        els.btnEntrar.textContent = estado.modoJogo === 'distancia'
          ? `🌐 Criar sala: ${time.nome} × ${adversario.nome}`
          : `⚽ Jogar: ${time.nome} × ${adversario.nome}`;
      }
    }
  }
}

function selecionarModo(modo) {
  if (modo !== 'sozinho' && modo !== 'local' && modo !== 'distancia') return;
  fecharConexaoOnline();
  estado.modoJogo = modo;
  estado.onlineAnfitriao = false;
  initAudio();
  tocar(600, 0.06, 'triangle', 0.05, 100);
  irParaPasso(0);
}

function irParaPasso(passo) {
  estado.passoCatalogo = passo;
  estado.avisoTime = '';
  if (passo !== 1 && passo !== 2) {
    // mantém a lista de times antiga escondida sem reconstruir
  }
  montarCatalogo();
  atualizarCatalogo();
  let alvo = null;
  if (passo === 0 && els.listaModos) {
    alvo = els.listaModos.querySelector('.modo-card.ativo') || els.listaModos.querySelector('.modo-card');
  } else if ((passo === 1 || passo === 2) && els.listaTimes) {
    alvo = els.listaTimes.querySelector('.time-card.ativa') || els.listaTimes.querySelector('.time-card');
  }
  if (alvo) alvo.focus({ preventScroll: true });
}

function selecionarTime(id) {
  const time = obterTime(id);
  if (!time) return;
  if (!timeLiberado(time)) {
    estado.avisoTime = `${time.nome} está bloqueado. Compre na Lojinha do portal por ${PRECO_REAL_MADRID} moedas para liberar.`;
    initAudio();
    tocar(170, 0.14, 'square', 0.06, -50);
    atualizarCatalogo();
    return;
  }
  estado.avisoTime = '';
  if (estado.passoCatalogo === 1) {
    timeSelecionadoId = time.id;
    if (timeAdversarioId === timeSelecionadoId) {
      timeAdversarioId = obterTime(time.rival).id === time.id
        ? (TIMES.find((t) => t.id !== time.id) || TIMES[0]).id
        : time.rival;
    }
    try {
      localStorage.setItem(TIME_SELECIONADO_KEY, time.id);
    } catch {
      // localStorage indisponível
    }
  } else {
    if (time.id === timeSelecionadoId) return;
    timeAdversarioId = time.id;
    try {
      localStorage.setItem(ADVERSARIO_SELECIONADO_KEY, time.id);
    } catch {
      // localStorage indisponível
    }
  }
  estado.timeNosId = timeSelecionadoId;
  estado.timeElesId = timeAdversarioId;
  initAudio();
  tocar(620, 0.06, 'triangle', 0.05, 120);
  atualizarCatalogo();
  atualizarHUD();
}

function avancarCatalogo() {
  if (estado.passoCatalogo === 0) {
    if (estado.modoJogo === 'distancia') irParaPasso(3);
    else irParaPasso(1);
  } else if (estado.passoCatalogo === 1) {
    irParaPasso(2);
  } else if (estado.passoCatalogo === 2) {
    if (estado.modoJogo === 'distancia') {
      estado.onlineAnfitriao = true;
      irParaPasso(3);
      iniciarCriacaoSalaOnline();
    } else {
      iniciarJogo();
    }
  }
}

function voltarCatalogo() {
  if (estado.passoCatalogo === 3) {
    fecharConexaoOnline();
    estado.onlineAnfitriao = false;
    irParaPasso(0);
  } else if (estado.passoCatalogo === 2) {
    irParaPasso(1);
  } else if (estado.passoCatalogo === 1) {
    irParaPasso(0);
  }
}

function abrirCatalogo() {
  soltarJoystick();
  fecharConexaoOnline();
  document.body.classList.remove('modo-local');
  entrada.limpar();
  estado.onlineAnfitriao = false;
  estado.rodando = false;
  estado.acabou = false;
  estado.catalogoAberto = true;
  estado.comemorando = 0;
  estado.tempo = DURACAO;
  estado.pontos = [0, 0];
  estado.particulas = [];
  estado.textos = [];
  estado.banner = '';
  estado.bannerT = 0;
  estado.bolaParadaT = 0;
  estado.moedasGanhas = 0;
  estado.avisoTime = '';
  estado.recompensaOnlineDada = false;
  estado.timeNosId = timeSelecionadoId;
  estado.timeElesId = timeAdversarioId;
  estado.jogadorHumano = null;
  estado.jogadorHumano2 = null;
  if (els.onlineStatus) els.onlineStatus.textContent = '';
  if (els.onlineCodigoSala) {
    els.onlineCodigoSala.hidden = true;
    els.onlineCodigoSala.textContent = '';
  }
  atualizarHUD();
  if (els.catalogo) els.catalogo.hidden = false;
  document.body.classList.add('catalogo-aberto');
  irParaPasso(0);
}

function inicializarCatalogo() {
  abrirCatalogo();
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

function aplicarMovimentoJogador(p, dt, mx, my) {
  const vel = 178 * multiplicadorVelocidadeJogador(p);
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

function atualizarHumano(dt, p = estado.jogadorHumano, opcoes = {}) {
  if (!p) return;
  const usarWASD = opcoes.wasd !== false;
  const usarSetas = opcoes.setas !== false;
  const usarJoystick = opcoes.joystick !== false;
  const idJoystick = opcoes.joystick === 2 ? 2 : 1;
  p.cdChute = Math.max(0, p.cdChute - dt);

  let mx = 0;
  let my = 0;
  if (usarWASD) {
    if (entrada.pressionada('KeyA')) mx -= 1;
    if (entrada.pressionada('KeyD')) mx += 1;
    if (entrada.pressionada('KeyW')) my -= 1;
    if (entrada.pressionada('KeyS')) my += 1;
  }
  if (usarSetas) {
    if (entrada.pressionada('ArrowLeft')) mx -= 1;
    if (entrada.pressionada('ArrowRight')) mx += 1;
    if (entrada.pressionada('ArrowUp')) my -= 1;
    if (entrada.pressionada('ArrowDown')) my += 1;
  }
  if (usarJoystick) {
    mx += idJoystick === 2 ? comandos.joystick2X : comandos.joystickX;
    my += idJoystick === 2 ? comandos.joystick2Y : comandos.joystickY;
  }
  aplicarMovimentoJogador(p, dt, mx, my);
}

function atualizarJogadorRemoto(dt) {
  const p = estado.jogadorHumano2;
  if (!p) return;
  p.cdChute = Math.max(0, p.cdChute - dt);
  aplicarMovimentoJogador(p, dt, estado.online.remoteDx || 0, estado.online.remoteDy || 0);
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
      const velGoleiro = 140 * multiplicadorVelocidadeJogador(p);
      p.vx = (dx / dist) * Math.min(velGoleiro, dist * 5);
      p.vy = (dy / dist) * Math.min(velGoleiro, dist * 5);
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
    const vel = (perseguindo ? 128 : 108) * multiplicadorVelocidadeJogador(p);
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

function trocarJogador(time = 0) {
  if (!estado.rodando || estado.comemorando > 0) return;
  const jogadores = estado.jogadores.filter((j) => j.time === time && j.papel !== 'goleiro');
  if (jogadores.length < 2) return;

  const atual = time === 0 ? estado.jogadorHumano : estado.jogadorHumano2;
  if (atual) {
    atual.vx = 0;
    atual.vy = 0;
  }
  const idx = jogadores.indexOf(atual);
  const proximo = jogadores[(idx + 1) % jogadores.length];
  if (time === 0) estado.jogadorHumano = proximo;
  else estado.jogadorHumano2 = proximo;
  proximo.cdChute = Math.min(proximo.cdChute, 0.1);
  somTroca();
}

function somTroca() {
  tocar(620, 0.07, 'triangle', 0.06, 140);
}

function chutarJogador(p) {
  if (!estado.rodando || estado.comemorando > 0) return;
  const bola = estado.bola;
  if (!p || !bola) return;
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

function chutarHumano() {
  chutarJogador(estado.jogadorHumano);
}

function chutarHumano2() {
  chutarJogador(estado.jogadorHumano2);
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

let peerJsPromise = null;

function ehConvidadoOnline() {
  return estado.modoJogo === 'distancia' && estado.papelOnline === 'guest';
}

function carregarPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerJsPromise) return peerJsPromise;
  peerJsPromise = new Promise((resolve, reject) => {
    const urls = [
      'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
      'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    ];
    let indice = 0;
    let finalizado = false;
    const falhar = () => {
      if (finalizado) return;
      finalizado = true;
      peerJsPromise = null;
      reject(new Error('Falha ao carregar PeerJS'));
    };
    const tentar = () => {
      if (indice >= urls.length) {
        falhar();
        return;
      }
      const script = document.createElement('script');
      script.src = urls[indice];
      indice += 1;
      let terminou = false;
      const timeout = setTimeout(() => {
        if (terminou) return;
        terminou = true;
        script.remove();
        tentar();
      }, 7000);
      script.onload = () => {
        if (terminou) return;
        terminou = true;
        clearTimeout(timeout);
        if (finalizado) return;
        if (window.Peer) {
          finalizado = true;
          resolve(window.Peer);
        } else {
          tentar();
        }
      };
      script.onerror = () => {
        if (terminou) return;
        terminou = true;
        clearTimeout(timeout);
        script.remove();
        tentar();
      };
      document.head.append(script);
    };
    tentar();
  });
  return peerJsPromise;
}

function gerarCodigoSala() {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let codigo = '';
  for (let i = 0; i < 5; i += 1) {
    codigo += caracteres[Math.floor(Math.random() * caracteres.length)];
  }
  return codigo;
}

function setOnlineStatus(texto) {
  estado.online.status = texto;
  if (els.onlineStatus) els.onlineStatus.textContent = texto;
  if (estado.passoCatalogo === 3 && els.resumoConfronto) {
    els.resumoConfronto.textContent = texto;
  }
}

function mensagemErroPeer(erro) {
  if (!erro) return 'Erro na conexão.';
  if (erro.type === 'peer-unavailable') return 'Sala não encontrada. Confira o código.';
  if (erro.type === 'unavailable-id') return 'Código de sala já em uso. Tente criar novamente.';
  if (erro.type === 'network') return 'Sem conexão com o servidor de salas. Verifique sua internet.';
  if (erro.type === 'server-error') return 'Servidor de salas indisponível. Tente novamente.';
  return `Erro na conexão${erro.type ? ` (${erro.type})` : ''}.`;
}

function fecharConexaoOnline() {
  const conn = estado.online.conn;
  const peer = estado.online.peer;
  estado.online.conn = null;
  estado.online.peer = null;
  try { if (conn) conn.close(); } catch (e) {}
  try { if (peer) peer.destroy(); } catch (e) {}
  estado.online.codigo = '';
  estado.online.envioT = 0;
  estado.online.remoteDx = 0;
  estado.online.remoteDy = 0;
  estado.online.conectado = false;
  estado.online.status = '';
  estado.online.convitePendente = false;
  estado.online.conviteAceito = false;
  estado.online.conviteRecusado = false;
  estado.papelOnline = null;
  esconderConviteOnline(true);
  if (els.onlineStatus) els.onlineStatus.textContent = '';
  if (els.onlineCodigoSala) {
    els.onlineCodigoSala.hidden = true;
    els.onlineCodigoSala.textContent = '';
  }
  if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
}

function mostrarConviteOnline() {
  if (els.onlineOpcoes) els.onlineOpcoes.hidden = true;
  if (els.onlineConvite) els.onlineConvite.hidden = false;
  if (els.onlineConviteTexto) {
    els.onlineConviteTexto.textContent = 'Seu amigo te convidou para jogar Gol! Futebol.';
  }
  setOnlineStatus('Você recebeu um convite para jogar. Aceite ou recuse.');
}

function esconderConviteOnline(mostrarOpcoes = false) {
  if (els.onlineConvite) els.onlineConvite.hidden = true;
  if (els.onlineOpcoes) els.onlineOpcoes.hidden = !mostrarOpcoes;
}

function enviarRespostaConviteOnline(aceito) {
  const conn = estado.online.conn;
  if (!conn || !conn.open) return;
  try {
    conn.send({ tipo: 'resposta_convite', aceito });
  } catch (e) {
    // conexão fechou
  }
}

function configurarConexaoOnline(conn, papel) {
  estado.online.conn = conn;
  estado.papelOnline = papel;

  conn.on('data', (dados) => {
    if (!dados || typeof dados !== 'object') return;
    if (papel === 'host') {
      if (dados.tipo === 'entrada') {
        estado.online.remoteDx = limitar(Number(dados.dx) || 0, -1, 1);
        estado.online.remoteDy = limitar(Number(dados.dy) || 0, -1, 1);
      } else if (dados.tipo === 'acao') {
        if (!estado.rodando || estado.comemorando > 0) return;
        if (dados.acao === 'chutar') chutarJogador(estado.jogadorHumano2);
        else if (dados.acao === 'trocar') trocarJogador(1);
      } else if (dados.tipo === 'resposta_convite') {
        if (dados.aceito) {
          estado.online.convitePendente = false;
          estado.online.conviteRecusado = false;
          estado.online.conviteAceito = true;
          if (estado.modoJogo === 'distancia' && estado.catalogoAberto && estado.passoCatalogo === 3) {
            setOnlineStatus('Convite aceito! Começando a partida...');
            iniciarPartidaOnlineHost();
          }
        } else {
          estado.online.convitePendente = false;
          estado.online.conviteAceito = false;
          estado.online.conviteRecusado = true;
          const connAtual = estado.online.conn;
          const peerAtual = estado.online.peer;
          estado.online.conn = null;
          estado.online.peer = null;
          try { if (connAtual) connAtual.close(); } catch (e) {}
          try { if (peerAtual) peerAtual.destroy(); } catch (e) {}
          if (els.onlineCodigoSala) els.onlineCodigoSala.hidden = true;
          setOnlineStatus('Seu amigo recusou o convite. Não é possível jogar.');
        }
      }
    } else if (papel === 'guest') {
      if (dados.tipo === 'convite') {
        estado.online.convitePendente = true;
        estado.online.conviteRecusado = false;
        estado.online.conviteAceito = false;
        mostrarConviteOnline();
      } else if (dados.tipo === 'estado') {
        aplicarSnapshotOnline(dados);
      }
    }
  });

  conn.on('open', () => {
    estado.online.conectado = true;
  });

  conn.on('close', () => {
    estado.online.conectado = false;
    if (els.btnEntrarSala && estado.catalogoAberto) els.btnEntrarSala.disabled = false;
    if (estado.online.conn === conn) estado.online.conn = null;
    if (estado.catalogoAberto) {
      if (estado.online.conviteRecusado) return;
      if (estado.papelOnline === 'host') {
        setOnlineStatus('Amigo desconectou. Aguardando alguém entrar com o código...');
      }
      return;
    }
    if (estado.papelOnline === 'guest') {
      estado.rodando = false;
      estado.acabou = true;
      estado.bannerT = 0;
    } else if (estado.papelOnline === 'host') {
      estado.online.remoteDx = 0;
      estado.online.remoteDy = 0;
      estado.jogadorHumano2 = null;
      estado.banner = 'AMIGO DESCONECTOU';
      estado.bannerT = 2.6;
      estado.corBanner = '#f87171';
    }
  });

  conn.on('error', () => {
    if (estado.catalogoAberto) setOnlineStatus('Erro na conexão com o amigo.');
  });
}

function enviarAcaoOnline(acao) {
  const conn = estado.online.conn;
  if (!conn || !conn.open) return;
  try {
    conn.send({ tipo: 'acao', acao });
  } catch (e) {
    // conexão fechou
  }
}

function atualizarEntradaConvidado(dt) {
  if (!estado.rodando) return;
  const conn = estado.online.conn;
  if (!conn || !conn.open) return;

  let mx = 0;
  let my = 0;
  if (entrada.pressionada('KeyA') || entrada.pressionada('ArrowLeft')) mx -= 1;
  if (entrada.pressionada('KeyD') || entrada.pressionada('ArrowRight')) mx += 1;
  if (entrada.pressionada('KeyW') || entrada.pressionada('ArrowUp')) my -= 1;
  if (entrada.pressionada('KeyS') || entrada.pressionada('ArrowDown')) my += 1;
  mx += comandos.joystickX;
  my += comandos.joystickY;
  const forca = Math.hypot(mx, my);
  if (forca > 0.18) {
    mx /= forca;
    my /= forca;
  } else {
    mx = 0;
    my = 0;
  }

  estado.online.envioT += dt;
  if (estado.online.envioT >= 0.04) {
    estado.online.envioT = 0;
    try {
      conn.send({ tipo: 'entrada', dx: mx, dy: my });
    } catch (e) {
      // conexão fechou
    }
  }
}

function aplicarSnapshotOnline(dados) {
  if (!dados || dados.tipo !== 'estado') return;
  if (estado.modoJogo !== 'distancia' || estado.papelOnline !== 'guest') return;

  if (estado.catalogoAberto) {
    estado.catalogoAberto = false;
    if (els.catalogo) els.catalogo.hidden = true;
    document.body.classList.remove('catalogo-aberto');
    entrada.limpar();
    atualizarAjudaModo();
  }

  estado.timeNosId = dados.timeNosId;
  estado.timeElesId = dados.timeElesId;
  estado.pontos = Array.isArray(dados.pontos) ? dados.pontos.slice() : [0, 0];
  estado.tempo = Number(dados.tempo) || 0;
  estado.comemorando = Number(dados.comemorando) || 0;
  estado.ultimoGol = dados.ultimoGol === undefined ? null : dados.ultimoGol;
  estado.banner = dados.banner || '';
  estado.bannerT = Number(dados.bannerT) || 0;
  estado.corBanner = dados.corBanner || '#facc15';
  estado.rodando = !!dados.rodando;
  estado.acabou = !!dados.acabou;

  const selecaoNos = obterTime(estado.timeNosId);
  const selecaoEles = obterTime(estado.timeElesId);
  estado.jogadores = Array.isArray(dados.jogadores)
    ? dados.jogadores.map((p) => ({
      ...p,
      selecao: p.time === 0 ? selecaoNos : selecaoEles,
    }))
    : [];
  estado.bola = dados.bola ? { ...dados.bola } : criarBola();
  estado.particulas = Array.isArray(dados.particulas) ? dados.particulas : [];
  estado.textos = Array.isArray(dados.textos) ? dados.textos : [];
  estado.jogadorHumano = null;
  estado.jogadorHumano2 = estado.jogadores.find((j) => j.time === 1 && j.papel === 'jogador') || null;

  if (estado.acabou) {
    if (!estado.recompensaOnlineDada) {
      estado.recompensaOnlineDada = true;
      const pontos = Array.isArray(estado.pontos) ? estado.pontos : [0, 0];
      if (pontos[1] > pontos[0] && darMoedasVitoria(RECOMPENSA_VITORIA)) {
        estado.moedasGanhas = RECOMPENSA_VITORIA;
      } else {
        estado.moedasGanhas = 0;
      }
    }
  } else {
    estado.moedasGanhas = 0;
    estado.recompensaOnlineDada = false;
  }

  atualizarHUD();
}

function enviarSnapshotOnline(dt = 0, forcar = false) {
  if (estado.modoJogo !== 'distancia' || estado.papelOnline !== 'host') return;
  const conn = estado.online.conn;
  if (!conn || !conn.open) return;
  estado.online.envioT += dt;
  if (!forcar && estado.online.envioT < 0.034) return;
  estado.online.envioT = 0;

  const snapshot = {
    tipo: 'estado',
    timeNosId: estado.timeNosId,
    timeElesId: estado.timeElesId,
    pontos: estado.pontos.slice(),
    tempo: estado.tempo,
    comemorando: estado.comemorando,
    ultimoGol: estado.ultimoGol,
    banner: estado.banner,
    bannerT: estado.bannerT,
    corBanner: estado.corBanner,
    rodando: estado.rodando,
    acabou: estado.acabou,
    jogadores: estado.jogadores.map((p) => ({
      time: p.time,
      papel: p.papel,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      dirX: p.dirX,
      dirY: p.dirY,
      dirAngulo: p.dirAngulo,
      numero: p.numero,
      raio: p.raio,
      cdChute: p.cdChute,
      querChutar: p.querChutar,
      corPele: p.corPele,
      corCabelo: p.corCabelo,
    })),
    bola: estado.bola ? {
      x: estado.bola.x,
      y: estado.bola.y,
      vx: estado.bola.vx,
      vy: estado.bola.vy,
      raio: estado.bola.raio,
      rot: estado.bola.rot,
    } : null,
    particulas: estado.particulas.slice(0, 70).map((p) => ({ ...p })),
    textos: estado.textos.slice(0, 20).map((t) => ({ ...t })),
  };

  try {
    conn.send(snapshot);
  } catch (e) {
    // conexão fechou
  }
}

function iniciarPartidaOnlineHost() {
  if (estado.modoJogo !== 'distancia' || estado.passoCatalogo !== 3 || !estado.online.conn) return;
  if (!estado.online.conviteAceito) return;
  estado.papelOnline = 'host';
  iniciarJogo();
  estado.online.remoteDx = 0;
  estado.online.remoteDy = 0;
  estado.online.envioT = 0;
  enviarSnapshotOnline(0, true);
}

async function iniciarCriacaoSalaOnline() {
  if (estado.modoJogo !== 'distancia') return;
  fecharConexaoOnline();
  estado.onlineAnfitriao = true;
  setOnlineStatus('Carregando conexão...');

  let Peer;
  try {
    Peer = await carregarPeerJS();
  } catch (e) {
    if (estado.catalogoAberto && estado.passoCatalogo === 3) {
      setOnlineStatus('Não foi possível carregar a conexão online. Verifique sua internet.');
    }
    return;
  }
  if (!estado.catalogoAberto || estado.passoCatalogo !== 3 || !estado.onlineAnfitriao) return;

  const codigo = gerarCodigoSala();
  const idPeer = `mpjgol-${codigo.toLowerCase()}`;
  let peer;
  try {
    peer = new Peer(idPeer, { debug: 0 });
  } catch (e) {
    setOnlineStatus('Não foi possível criar a sala.');
    return;
  }
  estado.online.peer = peer;
  estado.online.codigo = codigo;

  peer.on('open', () => {
    if (estado.online.peer !== peer) return;
    if (!estado.catalogoAberto || estado.passoCatalogo !== 3) return;
    if (els.onlineCodigoSala) {
      els.onlineCodigoSala.hidden = false;
      els.onlineCodigoSala.textContent = `Código da sala: ${codigo}`;
    }
    setOnlineStatus('Sala criada! Aguardando seu amigo entrar com o código...');
  });

  peer.on('connection', (conn) => {
    if (estado.online.peer !== peer) {
      try { conn.close(); } catch (e) {}
      return;
    }
    if (estado.online.conn) {
      try { conn.close(); } catch (e) {}
      return;
    }
    configurarConexaoOnline(conn, 'host');
    conn.on('open', () => {
      if (estado.modoJogo !== 'distancia' || !estado.catalogoAberto || estado.passoCatalogo !== 3) {
        try { conn.close(); } catch (e) {}
        return;
      }
      estado.online.conectado = true;
      estado.online.convitePendente = true;
      estado.online.conviteAceito = false;
      estado.online.conviteRecusado = false;
      try { conn.send({ tipo: 'convite' }); } catch (e) {}
      setOnlineStatus('Convite enviado! Aguardando seu amigo aceitar...');
    });
  });

  peer.on('error', (erro) => {
    if (estado.online.peer !== peer) return;
    if (!estado.online.conectado && estado.catalogoAberto) {
      setOnlineStatus(mensagemErroPeer(erro));
    }
  });
}

async function entrarSalaOnline() {
  if (estado.modoJogo !== 'distancia') return;
  const codigo = (els.onlineCodigoInput ? els.onlineCodigoInput.value : '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (codigo.length < 4) {
    setOnlineStatus('Digite o código da sala.');
    if (els.onlineCodigoInput) els.onlineCodigoInput.focus();
    return;
  }

  fecharConexaoOnline();
  estado.onlineAnfitriao = false;
  setOnlineStatus('Conectando à sala...');
  if (els.btnEntrarSala) els.btnEntrarSala.disabled = true;

  let Peer;
  try {
    Peer = await carregarPeerJS();
  } catch (e) {
    if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
    setOnlineStatus('Não foi possível carregar a conexão online. Verifique sua internet.');
    return;
  }
  if (!estado.catalogoAberto || estado.passoCatalogo !== 3) {
    if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
    return;
  }

  let peer;
  try {
    peer = new Peer({ debug: 0 });
  } catch (e) {
    if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
    setOnlineStatus('Não foi possível conectar.');
    return;
  }
  estado.online.peer = peer;
  estado.online.codigo = codigo;

  peer.on('open', () => {
    if (estado.online.peer !== peer) return;
    let conn;
    try {
      conn = peer.connect(`mpjgol-${codigo.toLowerCase()}`, { reliable: true });
    } catch (e) {
      conn = null;
    }
    if (!conn) {
      if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
      setOnlineStatus('Não foi possível conectar à sala.');
      return;
    }
    configurarConexaoOnline(conn, 'guest');
    conn.on('open', () => {
      if (estado.online.conn !== conn) return;
      estado.online.conectado = true;
      estado.online.convitePendente = false;
      estado.online.conviteAceito = false;
      estado.online.conviteRecusado = false;
      setOnlineStatus('Conectado! Aguardando o convite do anfitrião...');
    });
  });

  peer.on('error', (erro) => {
    if (estado.online.peer !== peer) return;
    if (els.btnEntrarSala) els.btnEntrarSala.disabled = false;
    if (!estado.online.conectado) setOnlineStatus(mensagemErroPeer(erro));
  });
}

function atualizarAjudaModo() {
  if (!els.ajuda) return;
  if (estado.modoJogo === 'local') {
    els.ajuda.textContent = 'Jogador 1: WASD + Espaço + Q (trocar) · Jogador 2: setas + Enter + C (trocar)! Vencer dá 30 moedas!';
  } else if (estado.modoJogo === 'distancia') {
    els.ajuda.textContent = estado.papelOnline === 'guest'
      ? 'Você é o convidado: mova com WASD/setas ou joystick e chute com Espaço ou ⚽. Vencer dá 30 moedas!'
      : 'Você é o anfitrião: WASD/setas ou joystick movem · Espaço/⚽ chuta · C/Q troca! Vencer dá 30 moedas!';
  } else {
    els.ajuda.textContent = 'WASD/setas ou joystick movem · Espaço ou botão ⚽ chuta · C ou 🔄 troca de jogador! Vencer dá 30 moedas!';
  }
}

function atualizar(dt) {
  if (ehConvidadoOnline()) {
    atualizarEntradaConvidado(dt);
    return;
  }
  if (estado.modoJogo === 'distancia' && estado.papelOnline === 'host' && (estado.rodando || estado.acabou)) {
    enviarSnapshotOnline(dt);
  }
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

  const humanos = new Set();
  if (estado.modoJogo === 'local') {
    atualizarHumano(dt, estado.jogadorHumano, { wasd: true, setas: false, joystick: true });
    atualizarHumano(dt, estado.jogadorHumano2, { wasd: false, setas: true, joystick: 2 });
    if (estado.jogadorHumano) humanos.add(estado.jogadorHumano);
    if (estado.jogadorHumano2) humanos.add(estado.jogadorHumano2);
  } else if (estado.modoJogo === 'distancia' && estado.papelOnline === 'host') {
    atualizarHumano(dt, estado.jogadorHumano, { wasd: true, setas: true, joystick: true });
    atualizarJogadorRemoto(dt);
    if (estado.jogadorHumano) humanos.add(estado.jogadorHumano);
    if (estado.jogadorHumano2) humanos.add(estado.jogadorHumano2);
  } else {
    atualizarHumano(dt, estado.jogadorHumano, { wasd: true, setas: true, joystick: true });
    if (estado.jogadorHumano) humanos.add(estado.jogadorHumano);
  }

  for (const p of estado.jogadores) {
    if (humanos.has(p)) continue;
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
    if (humanos.has(p) || !p.querChutar) continue;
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
  const kit = p.selecao;
  ctx.save();
  ctx.translate(p.x, p.y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 11, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kit.bonusVelocidade) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(3, 11, 20.5, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const ehHumano1 = p === estado.jogadorHumano;
  const ehHumano2 = p === estado.jogadorHumano2;
  if (ehHumano1 || ehHumano2) {
    ctx.strokeStyle = ehHumano1 ? '#fde047' : '#7dd3fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (estado.modoJogo !== 'sozinho') {
      ctx.fillStyle = ehHumano1 ? '#fde047' : '#7dd3fc';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ehHumano1 ? 'J1' : 'J2', 0, -27);
    }
  }

  // Corpo: camisa com padrão do time e calção
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, -1.5, 16, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = kit.camisa;
  ctx.fillRect(-18, -20, 36, 40);
  if (kit.padrao === 'vertical') {
    ctx.fillStyle = kit.camisa2;
    for (let x = -18; x < 18; x += 10) ctx.fillRect(x, -20, 5, 40);
  } else if (kit.padrao === 'horizontal') {
    ctx.fillStyle = kit.camisa2;
    for (let y = -17; y < 20; y += 10) ctx.fillRect(-18, y, 36, 5);
  }

  ctx.fillStyle = kit.calcao;
  ctx.fillRect(-18, 6.5, 36, 14);
  ctx.fillStyle = 'rgba(15,23,42,0.32)';
  ctx.fillRect(-18, 6.5, 36, 1.5);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.ellipse(-6, -4, 8, 5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(15,23,42,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -1.5, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Gola
  ctx.strokeStyle = kit.detalhe;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 3.2);
  ctx.quadraticCurveTo(0, 8.2, 6, 3.2);
  ctx.stroke();
  ctx.lineCap = 'butt';

  // Meiões e chuteiras
  const passo = Math.sin((p.passo + tempo) * 9) * 2.5;
  for (const lado of [-1, 1]) {
    const px = lado * 6.5 - passo * lado;
    ctx.fillStyle = kit.meiao;
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.rect(px - 3.2, 10.5, 6.4, 5.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = kit.chuteira;
    ctx.beginPath();
    ctx.ellipse(px + p.dirX * 1.2, 16.4, 5.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mangas e mãos
  ctx.fillStyle = kit.camisa;
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 1.5;
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(lado * 16, -3, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(-17.5, 1.6, 3.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17.5, 1.6, 3.7, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça / cabelo
  ctx.fillStyle = p.corPele;
  ctx.beginPath();
  ctx.arc(1, -6, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.corCabelo;
  ctx.beginPath();
  ctx.arc(-1, -6.8, 8.5, Math.PI * 0.5, Math.PI * 1.5);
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

  if (!estado.catalogoAberto && estado.acabou) {
    const [nos, eles] = estado.pontos;
    const timeNos = obterTime(estado.timeNosId);
    const timeEles = obterTime(estado.timeElesId);
    const souConvidado = ehConvidadoOnline();
    const meus = souConvidado ? eles : nos;
    const deles = souConvidado ? nos : eles;
    const resultado = meus > deles ? 'VITÓRIA!' : meus < deles ? 'DERROTA' : 'EMPATE';
    const linhas = [
      `Placar final: ${timeNos.nome} ${nos} × ${eles} ${timeEles.nome}`,
    ];
    if (meus > deles && estado.moedasGanhas > 0) {
      linhas.push(`+${estado.moedasGanhas} moedas pela vitória!`);
    }
    linhas.push('Clique/toque, Enter ou Espaço para voltar ao catálogo');
    desenharOverlay(ctx, resultado, linhas);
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
function configurarJoystickControle(baseId, knobId, aoMover) {
  const base = document.getElementById(baseId);
  const knob = document.getElementById(knobId);
  if (!base || !knob) return null;
  let ativo = false;
  let pointerId = null;

  const atualizar = (clientX, clientY) => {
    const rect = base.getBoundingClientRect();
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
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    let nx = dx / raio;
    let ny = dy / raio;
    if (Math.hypot(nx, ny) < 0.12) {
      nx = 0;
      ny = 0;
    }
    aoMover(nx, ny);
  };

  const soltar = () => {
    ativo = false;
    pointerId = null;
    knob.style.transform = 'translate(0px, 0px)';
    aoMover(0, 0);
  };

  base.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    initAudio();
    ativo = true;
    pointerId = e.pointerId;
    base.setPointerCapture?.(e.pointerId);
    atualizar(e.clientX, e.clientY);
  });
  base.addEventListener('pointermove', (e) => {
    if (!ativo || e.pointerId !== pointerId) return;
    e.preventDefault();
    atualizar(e.clientX, e.clientY);
  });
  base.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointerId) return;
    soltar();
  });
  base.addEventListener('pointercancel', soltar);
  base.addEventListener('lostpointercapture', soltar);
  return { soltar };
}

const joystickP1 = configurarJoystickControle(
  'joystick-base',
  'joystick-knob',
  (x, y) => {
    comandos.joystickX = x;
    comandos.joystickY = y;
  },
);
const joystickP2 = configurarJoystickControle(
  'joystick-base-2',
  'joystick-knob-2',
  (x, y) => {
    comandos.joystick2X = x;
    comandos.joystick2Y = y;
  },
);

function soltarJoystick() {
  if (joystickP1) joystickP1.soltar();
  if (joystickP2) joystickP2.soltar();
  comandos.joystickX = 0;
  comandos.joystickY = 0;
  comandos.joystick2X = 0;
  comandos.joystick2Y = 0;
}

bindBotao('btn-chutar', () => {
  if (estado.catalogoAberto) return;
  if (estado.acabou) abrirCatalogo();
  else if (ehConvidadoOnline()) enviarAcaoOnline('chutar');
  else chutarHumano();
});
bindBotao('btn-trocar', () => {
  if (estado.catalogoAberto) return;
  if (estado.acabou) abrirCatalogo();
  else if (ehConvidadoOnline()) enviarAcaoOnline('trocar');
  else trocarJogador(0);
});
bindBotao('btn-chutar-2', () => {
  if (estado.catalogoAberto || estado.modoJogo !== 'local') return;
  if (estado.acabou) abrirCatalogo();
  else chutarHumano2();
});
bindBotao('btn-trocar-2', () => {
  if (estado.catalogoAberto || estado.modoJogo !== 'local') return;
  if (estado.acabou) abrirCatalogo();
  else trocarJogador(1);
});
if (els.btnEntrar) {
  els.btnEntrar.addEventListener('click', () => {
    initAudio();
    if (!estado.catalogoAberto) return;
    avancarCatalogo();
  });
}
if (els.btnVoltar) {
  els.btnVoltar.addEventListener('click', () => {
    initAudio();
    if (!estado.catalogoAberto) return;
    voltarCatalogo();
  });
}
entrada.aoPressionar('KeyC', () => {
  if (estado.catalogoAberto || !estado.rodando) return;
  if (ehConvidadoOnline()) {
    enviarAcaoOnline('trocar');
    return;
  }
  if (estado.modoJogo === 'local') trocarJogador(1);
  else trocarJogador(0);
});
entrada.aoPressionar('KeyQ', () => {
  if (estado.catalogoAberto || !estado.rodando) return;
  if (ehConvidadoOnline()) {
    enviarAcaoOnline('trocar');
    return;
  }
  trocarJogador(0);
});

entrada.aoPressionar('Space', () => {
  if (estado.catalogoAberto) return;
  if (!estado.rodando) {
    abrirCatalogo();
    return;
  }
  if (ehConvidadoOnline()) {
    enviarAcaoOnline('chutar');
    return;
  }
  chutarHumano();
});

entrada.aoPressionar('Enter', () => {
  if (estado.catalogoAberto || !estado.rodando) return;
  if (ehConvidadoOnline()) {
    enviarAcaoOnline('chutar');
    return;
  }
  if (estado.modoJogo === 'local') chutarHumano2();
  else chutarHumano();
});

canvas.addEventListener('click', () => {
  initAudio();
  if (estado.catalogoAberto) return;
  if (estado.acabou) abrirCatalogo();
});

// No catálogo, Enter/Espaço acionam o botão focado ou avançam a etapa atual.
window.addEventListener('keydown', (evento) => {
  if (!estado.catalogoAberto || (evento.key !== 'Enter' && evento.key !== ' ')) return;
  const foco = document.activeElement;
  if (foco instanceof HTMLInputElement || foco instanceof HTMLTextAreaElement || foco instanceof HTMLSelectElement) {
    return;
  }
  evento.preventDefault();
  evento.stopImmediatePropagation();
  if (evento.repeat) return;
  if (foco instanceof HTMLButtonElement && els.catalogo && els.catalogo.contains(foco)) {
    foco.click();
    return;
  }
  avancarCatalogo();
}, true);

// Mantém o foco do teclado dentro do catálogo enquanto ele estiver aberto.
window.addEventListener('keydown', (evento) => {
  if (!estado.catalogoAberto || evento.key !== 'Tab' || !els.catalogo) return;
  const focaveis = [...els.catalogo.querySelectorAll('button:not([disabled])')];
  if (focaveis.length === 0) return;
  const primeiro = focaveis[0];
  const ultimo = focaveis[focaveis.length - 1];
  const atual = document.activeElement;
  if (evento.shiftKey) {
    if (atual === primeiro || !els.catalogo.contains(atual)) {
      evento.preventDefault();
      ultimo.focus();
    }
  } else if (atual === ultimo) {
    evento.preventDefault();
    primeiro.focus();
  }
}, true);

function navegarCatalogoPorTeclado(evento) {
  if (!estado.catalogoAberto || !els.listaTimes) return;
  const cartao = evento.target instanceof HTMLElement ? evento.target.closest('.time-card') : null;
  if (!cartao) return;
  const cartoes = [...els.listaTimes.querySelectorAll('.time-card')];
  const indice = cartoes.indexOf(cartao);
  if (indice < 0) return;
  const total = cartoes.length;
  let proximo = -1;
  if (evento.key === 'ArrowRight') {
    proximo = (indice + 1) % total;
  } else if (evento.key === 'ArrowLeft') {
    proximo = (indice - 1 + total) % total;
  } else if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
    const colunas = window.matchMedia('(min-width: 861px)').matches ? 6 : 3;
    const candidato = indice + (evento.key === 'ArrowDown' ? colunas : -colunas);
    if (candidato >= 0 && candidato < total) proximo = candidato;
  }
  if (proximo < 0) return;
  evento.preventDefault();
  cartoes[proximo].focus();
}

if (els.listaTimes) els.listaTimes.addEventListener('keydown', navegarCatalogoPorTeclado);

window.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Enter' || estado.catalogoAberto) return;
  initAudio();
  if (!estado.rodando) abrirCatalogo();
});

if (els.listaModos) {
  els.listaModos.addEventListener('click', (evento) => {
    const cartao = evento.target instanceof HTMLElement
      ? evento.target.closest('.modo-card')
      : null;
    if (!cartao) return;
    selecionarModo(cartao.dataset.modo);
  });
}

if (els.btnCriarSala) {
  els.btnCriarSala.addEventListener('click', () => {
    if (!estado.catalogoAberto) return;
    initAudio();
    fecharConexaoOnline();
    estado.modoJogo = 'distancia';
    estado.onlineAnfitriao = true;
    irParaPasso(1);
  });
}

if (els.btnEntrarSala) {
  els.btnEntrarSala.addEventListener('click', () => {
    initAudio();
    if (!estado.catalogoAberto || estado.passoCatalogo !== 3) return;
    entrarSalaOnline();
  });
}

if (els.btnAceitarConvite) {
  els.btnAceitarConvite.addEventListener('click', () => {
    if (!estado.online.conn || estado.modoJogo !== 'distancia') return;
    initAudio();
    estado.online.convitePendente = false;
    estado.online.conviteAceito = true;
    estado.online.conviteRecusado = false;
    enviarRespostaConviteOnline(true);
    esconderConviteOnline(false);
    setOnlineStatus('Convite aceito! Aguardando a partida começar...');
  });
}

if (els.btnRecusarConvite) {
  els.btnRecusarConvite.addEventListener('click', () => {
    if (estado.modoJogo !== 'distancia') return;
    initAudio();
    enviarRespostaConviteOnline(false);
    estado.online.convitePendente = false;
    estado.online.conviteAceito = false;
    estado.online.conviteRecusado = true;
    esconderConviteOnline(true);
    setOnlineStatus('Você recusou o convite. Não é possível jogar.');
  });
}

if (els.onlineCodigoInput) {
  els.onlineCodigoInput.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter') return;
    evento.preventDefault();
    evento.stopPropagation();
    initAudio();
    if (estado.catalogoAberto && estado.passoCatalogo === 3) entrarSalaOnline();
  });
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

inicializarCatalogo();

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar,
  desenhar,
});

motor.iniciar();
