const { jogos } = await import(`./jogos/catalogo.js?t=${Date.now()}`);

const lista = document.querySelector('#lista-jogos');
const saldoEl = document.querySelector('#saldoMoedas');
const listaShop = document.querySelector('#lista-loja');
const avisoLoja = document.querySelector('#aviso-loja');
const listaSkins = document.querySelector('#lista-skins');

const MOEDAS_KEY = 'alexkid_moedas_acumuladas';
const SKIN_ATIVA_KEY = 'alexkid_skin_ativa';

const ITENS_LOJA = [
  {
    id: 'vida_extra',
    icone: '❤️',
    nome: 'Vida Extra',
    descricao: 'Dá +1 vida em uma única partida do Alex Kid.',
    preco: 100,
    chave: 'alexkid_vidas_extras',
    tipo: 'contador',
  },
  {
    id: 'escudo_inicial',
    icone: '🛡️',
    nome: 'Escudo Inicial',
    descricao: 'Dá 3 usos do botão de escudo no Alex Kid, com 3 segundos de invencibilidade cada.',
    preco: 100,
    chave: 'alexkid_escudo_inicial',
    tipo: 'usos',
    usos: 3,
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
  {
    id: 'skin_papai_noel',
    icone: '🎅',
    nome: 'Papai Noel',
    descricao: 'Veste o Alex Kid de Papai Noel e faz ele lançar presentes.',
    preco: 200,
    chave: 'alexkid_skin_papai_noel',
    tipo: 'unico',
  },
  {
    id: 'skin_pinguim',
    icone: '🐧',
    nome: 'Pinguim',
    descricao: 'Transforma o Alex Kid em um pinguim que lança bolas de neve.',
    preco: 200,
    chave: 'alexkid_skin_pinguim',
    tipo: 'unico',
  },
  {
    id: 'skin_macaco',
    icone: '🐒',
    nome: 'Macaco',
    descricao: 'Transforma o Alex Kid em um macaco que lança bananas.',
    preco: 150,
    chave: 'alexkid_skin_macaco',
    tipo: 'unico',
  },
  {
    id: 'skin_empresario',
    icone: '💼',
    nome: 'Empresário',
    descricao: 'Veste o Alex Kid com terno e gravata e faz ele lançar maletas.',
    preco: 200,
    chave: 'alexkid_skin_empresario',
    tipo: 'unico',
  },
  {
    id: 'skin_videogame',
    icone: '🎮',
    nome: 'Videogame',
    descricao: 'Transforma o Alex Kid em um videogame com braços e pernas que lança controles.',
    preco: 200,
    chave: 'alexkid_skin_videogame',
    tipo: 'unico',
  },
  {
    id: 'skin_carro',
    icone: '🚗',
    nome: 'Carro',
    descricao: 'Transforma o Alex Kid em um carro que lança barulho.',
    preco: 200,
    chave: 'alexkid_skin_carro',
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
  if (item.tipo === 'contador' || item.tipo === 'usos') {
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
  if (item.tipo === 'usos' && atual > 0) return;
  if (item.tipo === 'contador' && item.max && atual >= item.max) return;

  try {
    localStorage.setItem(MOEDAS_KEY, String(saldo - item.preco));
    if (item.tipo === 'contador') {
      localStorage.setItem(item.chave, String(atual + 1));
    } else if (item.tipo === 'usos') {
      localStorage.setItem(item.chave, String(item.usos || 1));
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
  const comprado = (item.tipo === 'unico' && quantidade >= 1)
    || (item.tipo === 'usos' && quantidade > 0);
  const maximo = item.tipo === 'contador' && item.max && quantidade >= item.max;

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
    const limite = item.max ? `/${item.max}` : '';
    preco.textContent = `${item.preco} moedas · você tem ${quantidade}${limite}`;
  } else if (item.tipo === 'usos' && quantidade > 0) {
    const textoUsos = quantidade === 1 ? 'uso restante' : 'usos restantes';
    preco.textContent = `${item.preco} moedas · ${quantidade} ${textoUsos}`;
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

function selecionarSkin(item) {
  try {
    localStorage.setItem(SKIN_ATIVA_KEY, item.id);
    renderLoja(`Skin selecionada: ${item.nome}!`);
  } catch {
    renderLoja('Não foi possível salvar a skin escolhida neste navegador.');
  }
}

function criarCartaoSkin(item, ativa) {
  const cartao = document.createElement('button');
  cartao.type = 'button';
  cartao.className = 'cartao-skin' + (ativa ? ' ativa' : '');
  cartao.setAttribute('aria-pressed', ativa ? 'true' : 'false');

  const icone = document.createElement('span');
  icone.className = 'icone';
  icone.setAttribute('aria-hidden', 'true');
  icone.textContent = item.icone;

  const titulo = document.createElement('span');
  titulo.className = 'nome-skin';
  titulo.textContent = item.nome;

  const descricao = document.createElement('span');
  descricao.className = 'descricao-skin';
  descricao.textContent = item.descricao;

  const selo = document.createElement('span');
  selo.className = 'selo-skin';
  selo.textContent = ativa ? 'Em uso' : 'Usar';

  cartao.append(icone, titulo, descricao, selo);
  cartao.addEventListener('click', () => selecionarSkin(item));
  return cartao;
}

function renderCatalogoSkins() {
  if (!listaSkins) return;
  listaSkins.innerHTML = '';
  const skinsCompradas = ITENS_LOJA.filter(
    (item) => item.id.startsWith('skin_') && quantidadeDoItem(item) >= 1,
  );
  if (skinsCompradas.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'vazio';
    vazio.textContent = 'Você ainda não comprou nenhuma skin. Confira as opções na lojinha acima.';
    listaSkins.append(vazio);
    return;
  }
  const skinAtiva = lerValor(SKIN_ATIVA_KEY);
  for (const skin of skinsCompradas) {
    listaSkins.append(criarCartaoSkin(skin, skin.id === skinAtiva));
  }
}

function renderLoja(mensagem = '') {
  if (!saldoEl || !listaShop) return;
  const saldo = lerSaldo();
  saldoEl.textContent = String(saldo);
  listaShop.innerHTML = '';
  for (const item of ITENS_LOJA) {
    listaShop.append(criarCartaoLoja(item, saldo));
  }
  renderCatalogoSkins();
  if (avisoLoja && mensagem) avisoLoja.textContent = mensagem;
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

renderLoja();
window.addEventListener('storage', () => renderLoja());
