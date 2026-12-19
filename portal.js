const { jogos } = await import(`./jogos/catalogo.js?t=${Date.now()}`);

const lista = document.querySelector('#lista-jogos');
const saldoEl = document.querySelector('#saldoMoedas');
const listaShop = document.querySelector('#lista-loja');
const avisoLoja = document.querySelector('#aviso-loja');

const MOEDAS_KEY = 'alexkid_moedas_acumuladas';

const ITENS_LOJA = [
  {
    id: 'vida_extra',
    icone: '❤️',
    nome: 'Vida Extra',
    descricao: 'Comece o Alex Kid com +1 vida em cada partida (acumula até 5).',
    preco: 110,
    chave: 'alexkid_vidas_extras',
    tipo: 'contador',
    max: 5,
  },
  {
    id: 'escudo_inicial',
    icone: '🛡️',
    nome: 'Escudo Inicial',
    descricao: 'Comece cada partida do Alex Kid com 3 segundos de invencibilidade.',
    preco: 100,
    chave: 'alexkid_escudo_inicial',
    tipo: 'unico',
  },
  {
    id: 'prancha_dourada',
    icone: '🛹',
    nome: 'Prancha Dourada',
    descricao: 'Deixa a prancha do Alex Kid dourada para sempre.',
    preco: 125,
    chave: 'alexkid_prancha_dourada',
    tipo: 'unico',
  },
  {
    id: 'skin_skatista',
    icone: '🧢',
    nome: 'Skin de Skatista',
    descricao: 'Deixa o Alex Kid com visual de skatista e faz ele atirar skates.',
    preco: 150,
    chave: 'alexkid_skin_skatista',
    tipo: 'unico',
  },
  {
    id: 'cartas_douradas_truco',
    icone: '🃏',
    nome: 'Cartas Douradas no Truco',
    descricao: 'Deixa as cartas do Truco Mineiro com um visual dourado.',
    preco: 100,
    chave: 'truco_cartas_douradas',
    tipo: 'unico',
  },
  {
    id: 'skin_flamengo',
    icone: '⚽',
    nome: 'Personagem Flamengo',
    descricao: 'Veste o Alex Kid com a blusa rubro-negra do Flamengo e faz ele atirar uma bola de futebol.',
    preco: 150,
    chave: 'alexkid_skin_flamengo',
    tipo: 'unico',
  },
  {
    id: 'bola_dourada_penaltis',
    icone: '⚽',
    nome: 'Bola Dourada nos Pênaltis',
    descricao: 'Deixa a bola do Pênaltis Decisivos dourada e brilhante.',
    preco: 125,
    chave: 'penaltis_bola_dourada',
    tipo: 'unico',
  },
  {
    id: 'skin_brasil',
    icone: '🇧🇷',
    nome: 'Menino da Seleção',
    descricao: 'Veste o Alex Kid com a camisa do Brasil e faz ele lançar passarinhos amarelos com a blusa do Brasil.',
    preco: 150,
    chave: 'alexkid_skin_brasil',
    tipo: 'unico',
  },
  {
    id: 'skin_tigre',
    icone: '🐯',
    nome: 'Menino Tigre',
    descricao: 'Veste o Alex Kid com uma fantasia de tigre e faz ele lançar rugidos.',
    preco: 150,
    chave: 'alexkid_skin_tigre',
    tipo: 'unico',
  },
  {
    id: 'skin_cachorro',
    icone: '🐶',
    nome: 'Cachorro',
    descricao: 'Transforma o Alex Kid em um cachorro que lança arranhões.',
    preco: 200,
    chave: 'alexkid_skin_cachorro',
    tipo: 'unico',
  },
];

function lerSaldo() {
  try {
    return Math.max(0, parseInt(localStorage.getItem(MOEDAS_KEY), 10) || 0);
  } catch {
    return 0;
  }
}

function lerValor(chave) {
  try {
    return localStorage.getItem(chave) || '';
  } catch {
    return '';
  }
}

function quantidadeDoItem(item) {
  if (item.tipo === 'contador') {
    return Math.max(0, parseInt(lerValor(item.chave), 10) || 0);
  }
  return lerValor(item.chave) === '1' ? 1 : 0;
}

function comprarItem(item) {
  const saldo = lerSaldo();
  const atual = quantidadeDoItem(item);

  if (saldo < item.preco) {
    renderLoja('Moedas insuficientes. Jogue o Alex Kid para juntar mais!');
    return;
  }
  if (item.tipo === 'unico' && atual >= 1) return;
  if (item.tipo === 'contador' && atual >= item.max) return;

  try {
    localStorage.setItem(MOEDAS_KEY, String(saldo - item.preco));
    if (item.tipo === 'contador') {
      localStorage.setItem(item.chave, String(atual + 1));
    } else {
      localStorage.setItem(item.chave, '1');
    }
    renderLoja(`Você comprou: ${item.nome}!`);
  } catch {
    renderLoja('Não foi possível salvar a compra neste navegador.');
  }
}

function criarCartaoLoja(item, saldo) {
  const quantidade = quantidadeDoItem(item);
  const comprado = item.tipo === 'unico' && quantidade >= 1;
  const maximo = item.tipo === 'contador' && quantidade >= item.max;

  const cartao = document.createElement('article');
  cartao.className = 'item-loja' + (comprado ? ' comprado' : '');

  const icone = document.createElement('div');
  icone.className = 'icone';
  icone.setAttribute('aria-hidden', 'true');
  icone.textContent = item.icone;

  const titulo = document.createElement('h3');
  titulo.textContent = item.nome;

  const descricao = document.createElement('p');
  descricao.textContent = item.descricao;

  const preco = document.createElement('div');
  preco.className = 'preco';
  if (item.tipo === 'contador') {
    preco.textContent = `${item.preco} moedas · você tem ${quantidade}/${item.max}`;
  } else {
    preco.textContent = `${item.preco} moedas`;
  }

  const botao = document.createElement('button');
  botao.type = 'button';
  if (comprado) {
    botao.textContent = '✓ Comprado';
    botao.disabled = true;
  } else if (maximo) {
    botao.textContent = 'Máximo atingido';
    botao.disabled = true;
  } else if (saldo < item.preco) {
    botao.textContent = `Faltam ${item.preco - saldo} moedas`;
    botao.disabled = true;
  } else {
    botao.textContent = `Comprar por ${item.preco} moedas`;
    botao.addEventListener('click', () => comprarItem(item));
  }

  cartao.append(icone, titulo, descricao, preco, botao);
  return cartao;
}

function renderLoja(mensagem = '') {
  if (!saldoEl || !listaShop) return;
  const saldo = lerSaldo();
  saldoEl.textContent = String(saldo);
  listaShop.innerHTML = '';
  for (const item of ITENS_LOJA) {
    listaShop.append(criarCartaoLoja(item, saldo));
  }
  if (avisoLoja && mensagem) avisoLoja.textContent = mensagem;
}

function concederBonusUmaVez() {
  try {
    const chaveBonus = 'meusprimeirosjogos_bonus_1000';
    if (localStorage.getItem(chaveBonus) === '1') return false;
    const saldo = lerSaldo();
    localStorage.setItem(MOEDAS_KEY, String(saldo + 1000));
    localStorage.setItem(chaveBonus, '1');
    return true;
  } catch {
    return false;
  }
}

function criarCartao(jogo) {
  const link = document.createElement('a');
  link.className = 'cartao-jogo';
  link.href = `./jogos/${encodeURIComponent(jogo.pasta)}/?t=${Date.now()}`;

  const titulo = document.createElement('h3');
  titulo.textContent = jogo.titulo;

  const descricao = document.createElement('p');
  descricao.textContent = jogo.descricao || 'Sem descrição.';

  const jogar = document.createElement('span');
  jogar.className = 'jogar';
  jogar.textContent = 'Jogar →';

  link.append(titulo, descricao, jogar);
  return link;
}

if (!lista) {
  throw new Error('Elemento #lista-jogos não encontrado.');
}

if (jogos.length === 0) {
  const vazio = document.createElement('p');
  vazio.className = 'vazio';
  vazio.textContent =
    'Nenhum jogo cadastrado ainda. Copie jogos/_modelo e registre o jogo em jogos/catalogo.js.';
  lista.append(vazio);
} else {
  for (const jogo of jogos) {
    lista.append(criarCartao(jogo));
  }
}

const recebeuBonus = concederBonusUmaVez();
renderLoja(recebeuBonus ? '🎁 Você recebeu 1.000 moedas de presente!' : '');
window.addEventListener('storage', () => renderLoja());
