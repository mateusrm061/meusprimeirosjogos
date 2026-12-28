import { criarArmazenamento, limitar } from '../../biblioteca/index.js';

const MODELOS = {
  classica: 'Clássica',
  veloz: 'Veloz',
  craque: 'Craque',
};

const ESTAMPAS = {
  lisa: 'Lisa',
  listras: 'Listras',
  bolinhas: 'Bolinhas',
  ondas: 'Ondas',
};

const CORES = {
  principal: [
    ['Azul céu', '#38bdf8'],
    ['Vermelho', '#ef4444'],
    ['Verde', '#22c55e'],
    ['Amarelo', '#facc15'],
    ['Roxo', '#a855f7'],
    ['Rosa', '#ec4899'],
    ['Laranja', '#f97316'],
    ['Ciano', '#06b6d4'],
    ['Dourado', '#d4a017'],
    ['Branco', '#f8fafc'],
    ['Preto', '#111827'],
    ['Azul-marinho', '#1d4ed8'],
    ['Cinza', '#94a3b8'],
    ['Vinho', '#9f1239'],
  ],
  secundaria: [
    ['Branco', '#f8fafc'],
    ['Preto', '#111827'],
    ['Amarelo', '#facc15'],
    ['Vermelho', '#ef4444'],
    ['Azul céu', '#38bdf8'],
    ['Verde', '#22c55e'],
    ['Rosa', '#ec4899'],
    ['Laranja', '#f97316'],
    ['Roxo', '#a855f7'],
    ['Dourado', '#d4a017'],
    ['Cinza', '#94a3b8'],
    ['Ciano', '#06b6d4'],
  ],
  solado: [
    ['Preto', '#111827'],
    ['Branco', '#f8fafc'],
    ['Laranja', '#f97316'],
    ['Verde-limão', '#84cc16'],
    ['Azul céu', '#38bdf8'],
    ['Vermelho', '#ef4444'],
    ['Rosa', '#ec4899'],
    ['Dourado', '#d4a017'],
    ['Roxo', '#a855f7'],
    ['Cinza', '#64748b'],
  ],
  cadarco: [
    ['Amarelo', '#facc15'],
    ['Branco', '#f8fafc'],
    ['Preto', '#111827'],
    ['Vermelho', '#ef4444'],
    ['Azul céu', '#38bdf8'],
    ['Verde', '#22c55e'],
    ['Rosa', '#ec4899'],
    ['Laranja', '#f97316'],
  ],
};

const NOMES_SORTE = ['CRAQUE', 'LENDA', 'FERA', 'MAGO', 'REI', 'GOLAÇO', 'CAMISA10', 'RELÂMPAGO', 'ARTILHEIRO'];

const PADRAO = {
  modelo: 'classica',
  estampa: 'listras',
  principal: '#38bdf8',
  secundaria: '#f8fafc',
  solado: '#111827',
  cadarco: '#facc15',
  nome: 'CRAQUE',
  numero: '10',
};

const armazenamento = criarArmazenamento('estudio-chuteiras');
const svg = document.querySelector('#chuteira');
const palco = document.querySelector('#palco');
const resultado = document.querySelector('#resultado');
const rotuloModelo = document.querySelector('#rotulo-modelo');
const nomeBota = document.querySelector('#nome-bota');
const numeroBota = document.querySelector('#numero-bota');
const estampaEl = document.querySelector('#estampa');
const inputNome = document.querySelector('#input-nome');
const inputNumero = document.querySelector('#input-numero');
const btnPronto = document.querySelector('#btn-pronto');
const btnSortear = document.querySelector('#btn-sortear');
const falaJuiz = document.querySelector('#fala-juiz');
const notaFinal = document.querySelector('#nota-final');
const estrelas = document.querySelector('#estrelas');
const confete = document.querySelector('#confete');

const barras = {
  harmonia: document.querySelector('#barra-harmonia'),
  criatividade: document.querySelector('#barra-criatividade'),
  personalizacao: document.querySelector('#barra-personalizacao'),
  acabamento: document.querySelector('#barra-acabamento'),
};

const estado = { ...PADRAO };
let animacaoNota = null;
let tempoConfete = null;

function normalizarEstado() {
  if (!MODELOS[estado.modelo]) estado.modelo = PADRAO.modelo;
  if (!ESTAMPAS[estado.estampa]) estado.estampa = PADRAO.estampa;
  for (const categoria of Object.keys(CORES)) {
    const valido = CORES[categoria].some(([, valor]) => valor === estado[categoria]);
    if (!valido) estado[categoria] = PADRAO[categoria];
  }
  estado.nome = String(estado.nome || '').toUpperCase().slice(0, 12);
  estado.numero = String(estado.numero ?? '').replace(/\D/g, '').slice(0, 2);
}

function carregarDesign() {
  const salvo = armazenamento.ler('design', null);
  if (salvo && typeof salvo === 'object') {
    Object.assign(estado, salvo);
  }
  normalizarEstado();
}

function criarPaletas() {
  for (const categoria of Object.keys(CORES)) {
    const container = document.querySelector(`[data-categoria="${categoria}"]`);
    if (!container) continue;
    container.innerHTML = '';
    for (const [nome, valor] of CORES[categoria]) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'cor';
      botao.style.background = valor;
      botao.title = nome;
      botao.dataset.valor = valor;
      botao.setAttribute('aria-label', `${categoria}: ${nome}`);
      botao.setAttribute('aria-pressed', 'false');
      botao.addEventListener('click', () => {
        estado[categoria] = valor;
        atualizarTudo();
      });
      container.append(botao);
    }
  }
}

function aplicarPrevia() {
  svg.style.setProperty('--cor-principal', estado.principal);
  svg.style.setProperty('--cor-secundaria', estado.secundaria);
  svg.style.setProperty('--cor-solado', estado.solado);
  svg.style.setProperty('--cor-cadarco', estado.cadarco);

  svg.classList.remove('modelo-classica', 'modelo-veloz', 'modelo-craque');
  svg.classList.add(`modelo-${estado.modelo}`);
  document.querySelectorAll('.detalhe-modelo').forEach((grupo) => {
    grupo.classList.toggle('ativo', grupo.classList.contains(`detalhe-${estado.modelo}`));
  });

  if (estado.estampa === 'lisa') {
    estampaEl.style.display = 'none';
  } else {
    estampaEl.style.display = '';
    estampaEl.setAttribute('fill', `url(#pat-${estado.estampa})`);
  }

  rotuloModelo.textContent = MODELOS[estado.modelo];
  nomeBota.textContent = estado.nome.trim() || 'SEU NOME';
  numeroBota.textContent = estado.numero || '--';

  document.querySelectorAll('[data-modelo]').forEach((botao) => {
    const ativo = botao.dataset.modelo === estado.modelo;
    botao.classList.toggle('ativo', ativo);
    botao.setAttribute('aria-pressed', String(ativo));
  });

  document.querySelectorAll('[data-estampa]').forEach((botao) => {
    const ativo = botao.dataset.estampa === estado.estampa;
    botao.classList.toggle('ativo', ativo);
    botao.setAttribute('aria-pressed', String(ativo));
  });

  for (const categoria of Object.keys(CORES)) {
    document.querySelectorAll(`[data-categoria="${categoria}"] .cor`).forEach((botao) => {
      const ativa = botao.dataset.valor === estado[categoria];
      botao.classList.toggle('selecionada', ativa);
      botao.setAttribute('aria-pressed', String(ativa));
    });
  }
}

function invalidarResultado() {
  if (resultado && !resultado.hidden) resultado.hidden = true;
}

function atualizarTudo() {
  aplicarPrevia();
  armazenamento.salvar('design', estado);
  invalidarResultado();
}

function sincronizarCampos() {
  inputNome.value = estado.nome;
  inputNumero.value = estado.numero;
}

function hexParaRgb(hex) {
  const limpo = String(hex).replace('#', '');
  const completo = limpo.length === 3
    ? limpo.split('').map((c) => c + c).join('')
    : limpo;
  const numero = parseInt(completo, 16);
  return [(numero >> 16) & 255, (numero >> 8) & 255, numero & 255];
}

function distanciaCor(a, b) {
  const [r1, g1, b1] = hexParaRgb(a);
  const [r2, g2, b2] = hexParaRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

function luminancia(hex) {
  const [r, g, b] = hexParaRgb(hex).map((valor) => {
    const c = valor / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const l1 = luminancia(a);
  const l2 = luminancia(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function hashDesign(texto) {
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function falaDaNota(nota) {
  if (nota >= 9.5) return 'Nota máxima! Essa chuteira já nasceu lenda! 🏆';
  if (nota >= 9) return 'Chuteira de craque! O juiz ficou impressionado! 🌟';
  if (nota >= 8) return 'Muito estilo! Dá pra vestir e sair fazendo gol! 🔥';
  if (nota >= 6.5) return 'Boa chuteira! Só falta um toque de ousadia. 👟';
  if (nota >= 4.5) return 'Tá começando... mistura mais as cores e capricha na estampa!';
  return 'Hmm... o juiz achou meio sem graça. Solta a criatividade!';
}

function avaliarDesign() {
  const p = estado.principal;
  const s = estado.secundaria;
  const so = estado.solado;
  const c = estado.cadarco;

  const dPS = limitar(distanciaCor(p, s) / 280, 0, 1);
  const dPO = limitar(distanciaCor(p, so) / 280, 0, 1);
  const dCP = limitar(distanciaCor(c, p) / 260, 0, 1);
  const contrastePS = limitar((contraste(p, so) - 1) / 6, 0, 1);
  const harmonia = 1.1 * dPS + 0.9 * dPO + 0.6 * dCP + 0.4 * contrastePS;

  const coresUnicas = new Set([p, s, so, c]).size;
  const variedade = limitar((coresUnicas - 1) / 3, 0, 1);
  const estampaScore = estado.estampa === 'lisa' ? 0 : 0.8;
  const combinacoes = {
    classica: ['listras', 'lisa'],
    veloz: ['ondas', 'listras'],
    craque: ['bolinhas', 'lisa'],
  };
  const sinergia = (combinacoes[estado.modelo] || []).includes(estado.estampa) ? 0.7 : 0.25;
  const criatividade = variedade + estampaScore + sinergia;

  const tamanhoNome = estado.nome.trim().length;
  const nomeScore = tamanhoNome >= 3 ? 0.8 : tamanhoNome > 0 ? 0.4 : 0;
  const numeroValido = /^\d{1,2}$/.test(estado.numero) && Number(estado.numero) <= 99;
  const numeroScore = numeroValido ? 0.7 : 0;
  const modeloScore = 0.5;
  const destaqueSecundaria = distanciaCor(p, s) > 100 ? 0.5 : 0;
  const personalizacao = nomeScore + numeroScore + modeloScore + destaqueSecundaria;

  const soladoCadarco = distanciaCor(so, c) > 80 ? 0.5 : 0;
  const soladoSecundaria = distanciaCor(so, s) > 80 ? 0.5 : 0;
  const assinatura = [
    estado.modelo,
    estado.estampa,
    p,
    s,
    so,
    c,
    estado.nome,
    estado.numero,
  ].join('|');
  const ousadia = hashDesign(assinatura) * 0.5;
  const acabamento = 0.5 + soladoCadarco + soladoSecundaria + ousadia;

  const total = limitar(harmonia + criatividade + personalizacao + acabamento, 0, 10);
  const nota = Math.round(total * 10) / 10;

  return {
    nota,
    fala: falaDaNota(nota),
    categorias: {
      harmonia: { pontos: harmonia, max: 3 },
      criatividade: { pontos: criatividade, max: 2.5 },
      personalizacao: { pontos: personalizacao, max: 2.5 },
      acabamento: { pontos: acabamento, max: 2 },
    },
  };
}

function soltarConfete() {
  confete.innerHTML = '';
  const cores = ['#facc15', '#22c55e', '#38bdf8', '#f472b6', '#f97316', '#ffffff'];
  for (let i = 0; i < 52; i += 1) {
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

function animarNota(nota) {
  cancelAnimationFrame(animacaoNota);
  const inicio = performance.now();
  const duracao = 750;

  function passo(agora) {
    const t = Math.min(1, (agora - inicio) / duracao);
    const suave = 1 - (1 - t) ** 3;
    notaFinal.textContent = (nota * suave).toFixed(1);
    if (t < 1) {
      animacaoNota = requestAnimationFrame(passo);
    } else {
      notaFinal.textContent = nota.toFixed(1);
    }
  }

  animacaoNota = requestAnimationFrame(passo);
}

function mostrarResultado() {
  const avaliacao = avaliarDesign();
  resultado.hidden = false;
  falaJuiz.textContent = avaliacao.fala;

  const cheias = limitar(Math.round(avaliacao.nota / 2), 0, 5);
  estrelas.textContent = '★'.repeat(cheias) + '☆'.repeat(5 - cheias);

  for (const [nome, barra] of Object.entries(barras)) {
    if (!barra) continue;
    barra.style.width = '0%';
    const categoria = avaliacao.categorias[nome];
    const porcentagem = Math.round((categoria.pontos / categoria.max) * 100);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        barra.style.width = `${porcentagem}%`;
      });
    });
  }

  animarNota(avaliacao.nota);

  palco.classList.remove('comemorando');
  void palco.offsetWidth;
  palco.classList.add('comemorando');
  setTimeout(() => palco.classList.remove('comemorando'), 700);

  if (avaliacao.nota >= 8) soltarConfete();

  if (window.innerWidth < 900) {
    resultado.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function escolher(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function corSorteada(categoria, evitar = []) {
  const opcoes = CORES[categoria].map(([, valor]) => valor);
  const filtradas = opcoes.filter((valor) => !evitar.includes(valor));
  return escolher(filtradas.length > 0 ? filtradas : opcoes);
}

function sortearDesign() {
  estado.modelo = escolher(Object.keys(MODELOS));
  estado.estampa = escolher(Object.keys(ESTAMPAS));
  estado.principal = corSorteada('principal');
  estado.secundaria = corSorteada('secundaria', [estado.principal]);
  estado.solado = corSorteada('solado', [estado.principal]);
  estado.cadarco = corSorteada('cadarco', [estado.principal, estado.solado]);
  estado.nome = escolher(NOMES_SORTE);
  estado.numero = String(1 + Math.floor(Math.random() * 99));
  sincronizarCampos();
  atualizarTudo();
}

document.querySelectorAll('[data-modelo]').forEach((botao) => {
  botao.addEventListener('click', () => {
    estado.modelo = botao.dataset.modelo;
    atualizarTudo();
  });
});

document.querySelectorAll('[data-estampa]').forEach((botao) => {
  botao.addEventListener('click', () => {
    estado.estampa = botao.dataset.estampa;
    atualizarTudo();
  });
});

inputNome.addEventListener('input', () => {
  inputNome.value = inputNome.value
    .toUpperCase()
    .replace(/[^A-ZÀ-Ü0-9 ]/g, '')
    .slice(0, 12);
  estado.nome = inputNome.value;
  atualizarTudo();
});

inputNumero.addEventListener('input', () => {
  inputNumero.value = inputNumero.value.replace(/\D/g, '').slice(0, 2);
  estado.numero = inputNumero.value;
  atualizarTudo();
});

btnPronto.addEventListener('click', mostrarResultado);
btnSortear.addEventListener('click', sortearDesign);

carregarDesign();
criarPaletas();
sincronizarCampos();
aplicarPrevia();
