import { criarArmazenamento } from '../../biblioteca/index.js';

const JOGADORES = [
  {
    id: 'vinicius',
    nome: 'Vinícius Jr.',
    bandeira: '🇧🇷',
    posicao: 'Atacante',
    iniciais: 'VJ',
    numero: 7,
    gols: 24,
    assistencias: 11,
    titulos: ['La Liga', 'Champions League', 'Copa do Rei', 'Supercopa da Espanha', 'Copa do Mundo 2026'],
    premios: ['Melhor Jogador da Temporada', 'Craque da Champions', 'Chuteira de Ouro'],
    cor1: '#22c55e',
    cor2: '#0f766e',
  },
  {
    id: 'mbappe',
    nome: 'Kylian Mbappé',
    bandeira: '🇫🇷',
    posicao: 'Atacante',
    iniciais: 'KM',
    numero: 9,
    gols: 31,
    assistencias: 8,
    titulos: ['La Liga', 'Champions League', 'Copa do Rei', 'Copa do Mundo 2026', 'Mundial de Clubes'],
    premios: ['Melhor Jogador da Copa 2026', 'Melhor Jogador da Temporada', 'Artilheiro da Temporada'],
    cor1: '#3b82f6',
    cor2: '#1e3a8a',
  },
  {
    id: 'haaland',
    nome: 'Erling Haaland',
    bandeira: '🇳🇴',
    posicao: 'Centroavante',
    iniciais: 'EH',
    numero: 9,
    gols: 36,
    assistencias: 5,
    titulos: ['Premier League', 'FA Cup', 'Copa da Liga Inglesa', 'Champions League'],
    premios: ['Chuteira de Ouro', 'Artilheiro da Premier League', 'Melhor Jogador da Temporada'],
    cor1: '#ef4444',
    cor2: '#7f1d1d',
  },
  {
    id: 'bellingham',
    nome: 'Jude Bellingham',
    bandeira: '🇬🇧',
    posicao: 'Meio-campista',
    iniciais: 'JB',
    numero: 5,
    gols: 19,
    assistencias: 13,
    titulos: ['La Liga', 'Champions League', 'Supercopa da UEFA', 'Mundial de Clubes'],
    premios: ['Melhor Meio-Campista da Temporada', 'Craque da Temporada', 'Melhor Jogador da Temporada'],
    cor1: '#e2e8f0',
    cor2: '#475569',
  },
  {
    id: 'yamal',
    nome: 'Lamine Yamal',
    bandeira: '🇪🇸',
    posicao: 'Ponta',
    iniciais: 'LY',
    numero: 10,
    gols: 17,
    assistencias: 15,
    titulos: ['La Liga', 'Copa do Rei', 'Supercopa da Espanha', 'Champions League'],
    premios: ['Melhor Jovem da Temporada', 'Assistente da Temporada', 'Craque da Temporada'],
    cor1: '#f59e0b',
    cor2: '#b91c1c',
  },
];

const armazenamento = criarArmazenamento('adivinhacao');

const arena = document.querySelector('#arena');
const grade = document.querySelector('#grade-jogadores');
const btnConfirmar = document.querySelector('#btn-confirmar');
const resultado = document.querySelector('#resultado');
const resultadoIcone = document.querySelector('#resultado-icone');
const resultadoTitulo = document.querySelector('#resultado-titulo');
const resultadoTexto = document.querySelector('#resultado-texto');
const confete = document.querySelector('#confete');
const elAcertos = document.querySelector('#acertos');
const elSequencia = document.querySelector('#sequencia');
const elMelhor = document.querySelector('#melhor');
const elRodadas = document.querySelector('#rodadas');

const estado = {
  acertos: 0,
  sequencia: 0,
  melhor: 0,
  rodadas: 0,
  selecionado: null,
  vencedor: null,
  revelado: false,
  revelando: false,
};

const cartas = new Map();
let tempoConfete = null;
let tempoRevelacao = null;

function numeroSalvo(valor) {
  const numero = parseInt(valor, 10);
  return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

function carregarPlacar() {
  const salvo = armazenamento.ler('placar', null);
  if (salvo && typeof salvo === 'object') {
    estado.acertos = numeroSalvo(salvo.acertos);
    estado.sequencia = numeroSalvo(salvo.sequencia);
    estado.melhor = Math.max(numeroSalvo(salvo.melhor), estado.sequencia);
    estado.rodadas = numeroSalvo(salvo.rodadas);
  }
}

function salvarPlacar() {
  armazenamento.salvar('placar', {
    acertos: estado.acertos,
    sequencia: estado.sequencia,
    melhor: estado.melhor,
    rodadas: estado.rodadas,
  });
}

function atualizarPlacar() {
  elAcertos.textContent = String(estado.acertos);
  elSequencia.textContent = String(estado.sequencia);
  elMelhor.textContent = String(estado.melhor);
  elRodadas.textContent = String(estado.rodadas);
}

function escolher(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function gerarTrofeus(jogador) {
  const quantidade = 1 + Math.floor(Math.random() * 3);
  const melhoresDaTemporada = [...jogador.premios];
  const conquistas = [...jogador.titulos];
  const trofeus = [];

  // Às vezes o jogador se destaca por prêmios individuais de melhor da temporada.
  if (Math.random() < 0.4) {
    trofeus.push(escolher(melhoresDaTemporada));
  }

  while (trofeus.length < quantidade) {
    const usarPremioIndividual = Math.random() < 0.3;
    const fonte = usarPremioIndividual ? melhoresDaTemporada : conquistas;
    const opcoes = fonte.filter((item) => !trofeus.includes(item));
    if (opcoes.length > 0) {
      trofeus.push(escolher(opcoes));
      continue;
    }
    const restantes = [...conquistas, ...melhoresDaTemporada].filter(
      (item) => !trofeus.includes(item),
    );
    if (restantes.length === 0) break;
    trofeus.push(escolher(restantes));
  }

  return trofeus;
}

function embaralhar(lista) {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function criarCarta(jogador) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'carta-jogador';
  botao.dataset.id = jogador.id;
  botao.style.setProperty('--cor1', jogador.cor1);
  botao.style.setProperty('--cor2', jogador.cor2);
  botao.setAttribute('aria-label', `${jogador.nome}, ${jogador.posicao}`);

  const topo = document.createElement('span');
  topo.className = 'carta-topo';

  const bandeira = document.createElement('span');
  bandeira.className = 'bandeira';
  bandeira.setAttribute('aria-hidden', 'true');
  bandeira.textContent = jogador.bandeira;

  const numero = document.createElement('span');
  numero.className = 'numero-camisa';
  numero.textContent = `#${jogador.numero}`;

  topo.append(bandeira, numero);

  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = jogador.iniciais;

  const nome = document.createElement('span');
  nome.className = 'nome-jogador';
  nome.textContent = jogador.nome;

  const posicao = document.createElement('span');
  posicao.className = 'posicao';
  posicao.textContent = jogador.posicao;

  const trofeus = gerarTrofeus(jogador);

  const estatisticas = document.createElement('span');
  estatisticas.className = 'estatisticas';

  const dadosTemporada = [
    ['⚽ Gols', jogador.gols, 'Gols na temporada'],
    ['🅰️ Assistências', jogador.assistencias, 'Assistências na temporada'],
    ['🏆 Troféus', trofeus.length, `Conquistas: ${trofeus.join(', ')}`],
  ];

  for (const [rotulo, valor, dica] of dadosTemporada) {
    const item = document.createElement('span');
    item.className = 'estatistica';
    item.title = dica;

    const nomeStat = document.createElement('span');
    nomeStat.className = 'stat-rotulo';
    nomeStat.textContent = rotulo;

    const numeroStat = document.createElement('strong');
    numeroStat.textContent = String(valor);

    item.append(nomeStat, numeroStat);
    estatisticas.append(item);
  }

  const listaTrofeus = document.createElement('span');
  listaTrofeus.className = 'lista-trofeus';
  for (const titulo of trofeus) {
    const ehPremioIndividual = jogador.premios.includes(titulo);
    const chip = document.createElement('span');
    chip.className = 'chip-trofeu' + (ehPremioIndividual ? ' premio' : '');
    chip.textContent = `${ehPremioIndividual ? '🥇' : '🏆'} ${titulo}`;
    listaTrofeus.append(chip);
  }

  const selo = document.createElement('span');
  selo.className = 'selo-carta';
  selo.setAttribute('aria-hidden', 'true');

  botao.append(topo, avatar, nome, posicao, estatisticas, listaTrofeus, selo);
  botao.addEventListener('click', () => selecionarJogador(jogador.id));

  cartas.set(jogador.id, botao);
  return botao;
}

function renderizarJogadores() {
  cartas.clear();
  grade.innerHTML = '';
  for (const jogador of embaralhar(JOGADORES)) {
    grade.append(criarCarta(jogador));
  }
}

function selecionarJogador(id) {
  if (estado.revelado || estado.revelando) return;
  estado.selecionado = id;
  atualizarCartas();
  btnConfirmar.disabled = false;
}

function atualizarCartas() {
  const vencedor = JOGADORES.find((jogador) => jogador.id === estado.vencedor);

  for (const [id, carta] of cartas) {
    const selecionada = id === estado.selecionado;
    const vencedora = estado.revelado && id === estado.vencedor;
    const apagada = estado.revelado && !vencedora;

    carta.classList.toggle('selecionado', selecionada && !estado.revelado);
    carta.classList.toggle('vencedor', vencedora);
    carta.classList.toggle('apagado', apagada);

    const selo = carta.querySelector('.selo-carta');
    if (vencedora) {
      selo.textContent = '🏆 Bola de Ouro!';
    } else if (selecionada && estado.revelado) {
      selo.textContent = 'Seu palpite';
    } else if (selecionada) {
      selo.textContent = 'Selecionado';
    } else {
      selo.textContent = '';
    }

    if (estado.revelado) {
      carta.setAttribute('aria-disabled', 'true');
    } else {
      carta.removeAttribute('aria-disabled');
    }
  }

  if (estado.revelado && vencedor) {
    document.querySelector('#pergunta').textContent = `${vencedor.nome} é o dono da Bola de Ouro!`;
    document.querySelector('#subtitulo').textContent = estado.selecionado === vencedor.id
      ? 'Você leu o futuro! Aperte o botão para jogar outra rodada.'
      : 'Quase! Aperte o botão e tente de novo na próxima rodada.';
  } else if (!estado.revelado) {
    document.querySelector('#pergunta').textContent = 'Quem vai ganhar a Bola de Ouro?';
    document.querySelector('#subtitulo').textContent = estado.selecionado
      ? 'Palpite escolhido! Agora confirme para revelar o vencedor.'
      : 'Escolha um dos cinco craques e confirme seu palpite.';
  }
}

function soltarConfete() {
  confete.innerHTML = '';
  const cores = ['#fde047', '#22c55e', '#38bdf8', '#f472b6', '#f97316', '#ffffff'];
  for (let i = 0; i < 56; i += 1) {
    const pedaco = document.createElement('span');
    pedaco.style.left = `${Math.random() * 100}%`;
    pedaco.style.background = cores[Math.floor(Math.random() * cores.length)];
    pedaco.style.animationDelay = `${Math.random() * 0.25}s`;
    pedaco.style.animationDuration = `${1.6 + Math.random() * 0.9}s`;
    pedaco.style.transform = `rotate(${Math.random() * 360}deg)`;
    confete.append(pedaco);
  }
  clearTimeout(tempoConfete);
  tempoConfete = setTimeout(() => {
    confete.innerHTML = '';
  }, 3300);
}

function mostrarResultado(acertou, vencedor) {
  resultado.hidden = false;
  resultado.classList.toggle('vitoria', acertou);
  resultado.classList.toggle('derrota', !acertou);

  if (acertou) {
    resultadoIcone.textContent = '🏆';
    resultadoTitulo.textContent = 'Você acertou!';
    resultadoTexto.textContent = `${vencedor.nome} é o grande vencedor da Bola de Ouro!`;
    soltarConfete();
  } else {
    resultadoIcone.textContent = '🔮';
    resultadoTitulo.textContent = 'Não foi dessa vez...';
    resultadoTexto.textContent = `O vencedor foi ${vencedor.nome}. Tente acertar na próxima!`;
  }
}

function revelarVencedor() {
  if (!estado.selecionado || estado.revelando) return;
  estado.revelando = true;
  btnConfirmar.disabled = true;
  btnConfirmar.textContent = 'Revelando...';
  arena.classList.add('suspense');
  resultado.hidden = true;

  const vencedor = JOGADORES[Math.floor(Math.random() * JOGADORES.length)];
  estado.vencedor = vencedor.id;

  tempoRevelacao = setTimeout(() => {
    arena.classList.remove('suspense');
    estado.revelando = false;
    estado.revelado = true;

    const acertou = estado.selecionado === vencedor.id;
    estado.rodadas += 1;
    if (acertou) {
      estado.acertos += 1;
      estado.sequencia += 1;
      estado.melhor = Math.max(estado.melhor, estado.sequencia);
    } else {
      estado.sequencia = 0;
    }

    salvarPlacar();
    atualizarPlacar();
    atualizarCartas();
    mostrarResultado(acertou, vencedor);

    btnConfirmar.disabled = false;
    btnConfirmar.textContent = 'Jogar próxima rodada';

    if (window.innerWidth < 700) {
      resultado.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, 850);
}

function novaRodada() {
  clearTimeout(tempoRevelacao);
  arena.classList.remove('suspense');
  estado.selecionado = null;
  estado.vencedor = null;
  estado.revelado = false;
  estado.revelando = false;
  resultado.hidden = true;
  btnConfirmar.disabled = true;
  btnConfirmar.textContent = 'Confirmar palpite';
  renderizarJogadores();
  atualizarCartas();
}

btnConfirmar.addEventListener('click', () => {
  if (estado.revelado) {
    novaRodada();
  } else {
    revelarVencedor();
  }
});

carregarPlacar();
atualizarPlacar();
renderizarJogadores();
atualizarCartas();
