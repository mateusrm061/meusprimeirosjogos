const [{ jogos }, contas] = await Promise.all([
  import(`./jogos/catalogo.js?t=${Date.now()}`),
  import(`./biblioteca/contas.js?t=${Date.now()}`),
]);

const lista = document.querySelector('#lista-jogos');
const saldoEl = document.querySelector('#saldoMoedas');
const listaShop = document.querySelector('#lista-loja');
const avisoLoja = document.querySelector('#aviso-loja');
const listaSkins = document.querySelector('#lista-skins');

const portaoJogos = document.querySelector('#portao-jogos');
const conteudoLiberado = document.querySelector('#conteudo-liberado');
const formContaPortal = document.querySelector('#form-conta-portal');
const btnCriarConta = document.querySelector('#btn-criar-conta');
const cartaoContaLateral = document.querySelector('#cartao-conta-lateral');
const btnCriarContaLado = document.querySelector('#btn-criar-conta-lado');
const toastPortal = document.querySelector('#toast-portal');
const btnEntrarContaLado = document.querySelector('#btn-entrar-conta-lado');
const contaModoTitulo = document.querySelector('#conta-modo-titulo');
const campoApelido = document.querySelector('#campo-apelido');
const campoNascimento = document.querySelector('#campo-nascimento');
const campoSenha = document.querySelector('#campo-senha');
const avisoContaPortal = document.querySelector('#aviso-conta-portal');
const btnEntrarPortal = document.querySelector('#btn-entrar-portal');
const perfilPortal = document.querySelector('#perfil-portal');
const perfilPortalNome = document.querySelector('#perfil-portal-nome');
const perfilPortalApelido = document.querySelector('#perfil-portal-apelido');
const btnSairPortal = document.querySelector('#btn-sair-portal');
const btnAdmin = document.querySelector('#btn-admin');
const painelAdmin = document.querySelector('#painel-admin');
const btnFecharAdmin = document.querySelector('#btn-fechar-admin');
const listaAdminJogos = document.querySelector('#lista-admin-jogos');
const adminNovoTitulo = document.querySelector('#admin-novo-titulo');
const adminNovaPasta = document.querySelector('#admin-nova-pasta');
const adminNovaDescricao = document.querySelector('#admin-nova-descricao');
const btnAdminAddJogo = document.querySelector('#btn-admin-add-jogo');
const btnSalvarCatalogo = document.querySelector('#btn-salvar-catalogo');
const btnRestaurarCatalogo = document.querySelector('#btn-restaurar-catalogo');
const avisoAdminJogos = document.querySelector('#aviso-admin-jogos');
const btnAdminTudo = document.querySelector('#btn-admin-tudo');
const adminMoedasQtd = document.querySelector('#admin-moedas-qtd');
const btnAdminMoedasEu = document.querySelector('#btn-admin-moedas-eu');
const adminMoedasApelido = document.querySelector('#admin-moedas-apelido');
const btnAdminMoedasJogador = document.querySelector('#btn-admin-moedas-jogador');
const adminMoedasJogadorSelect = document.querySelector('#admin-moedas-jogador-select');
const adminDoacaoConfirmar = document.querySelector('#admin-doacao-confirmar');
const adminDoacaoTexto = document.querySelector('#admin-doacao-texto');
const btnAdminConfirmarDoacao = document.querySelector('#btn-admin-confirmar-doacao');
const btnAdminCancelarDoacao = document.querySelector('#btn-admin-cancelar-doacao');
const listaAdminItens = document.querySelector('#lista-admin-itens');
const avisoAdminItens = document.querySelector('#aviso-admin-itens');
const btnAmigos = document.querySelector('#btn-amigos');
const painelAmigos = document.querySelector('#painel-amigos');
const btnFecharAmigos = document.querySelector('#btn-fechar-amigos');
const amigoApelido = document.querySelector('#amigo-apelido');
const amigosDisponiveis = document.querySelector('#amigos-disponiveis');
const btnEnviarAmizade = document.querySelector('#btn-enviar-amizade');
const avisoAmigos = document.querySelector('#aviso-amigos');
const listaMeusAmigos = document.querySelector('#lista-meus-amigos');
const listaPedidosRecebidos = document.querySelector('#lista-pedidos-recebidos');
const listaPedidosEnviados = document.querySelector('#lista-pedidos-enviados');

let usuarioAtual = null;
let doacaoPendente = null;
let toastTimeout = null;
let modoConta = 'criar';

const CATALOGO_KEY = 'mpj_catalogo_custom_v1';

function clonarCatalogo(lista) {
  return lista.map((jogo) => ({ ...jogo, oculto: !!jogo.oculto }));
}

function carregarCatalogo() {
  try {
    const bruto = localStorage.getItem(CATALOGO_KEY);
    if (bruto) {
      const salvo = JSON.parse(bruto);
      if (Array.isArray(salvo)) {
        const valido = salvo
          .filter((jogo) => jogo && typeof jogo === 'object')
          .map((jogo) => ({
            id: String(jogo.id || jogo.pasta || Date.now()),
            titulo: String(jogo.titulo || ''),
            descricao: String(jogo.descricao || ''),
            pasta: String(jogo.pasta || ''),
            oculto: !!jogo.oculto,
          }))
          .filter((jogo) => jogo.titulo && jogo.pasta);
        return valido;
      }
    }
  } catch {
    // usa o catálogo original
  }
  return clonarCatalogo(jogos);
}

function normalizarApelidoAdmin(valor) {
  return contas.chaveConta(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function ehAdmin(conta) {
  if (!conta) return false;
  if (normalizarApelidoAdmin(conta.apelido) === 'mateusadm_oficial') return true;
  try {
    return normalizarApelidoAdmin(localStorage.getItem('mpj_conta_ativa')) === 'mateusadm_oficial';
  } catch {
    return false;
  }
}

let catalogoAtual = carregarCatalogo();
let catalogoAdminTrabalho = [];

const MOEDAS_KEY = 'alexkid_moedas_acumuladas';
const SKIN_ATIVA_KEY = 'alexkid_skin_ativa';
const REMOCAO_ADMIN_KEY = 'mpj_remocao_10b_admin_v1';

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
    id: 'real_madrid_gol',
    icone: '👑',
    nome: 'Real Madrid no Gol! Futebol',
    descricao: 'Libera o time Real Madrid no Gol! Futebol. Os jogadores do Real Madrid correm mais rápido que os times normais.',
    preco: 350,
    chave: 'gol_real_madrid',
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
  {
    id: 'skin_boneco_neve',
    icone: '⛄',
    nome: 'Boneco de Neve',
    descricao: 'Transforma o Alex Kid em um boneco de neve que lança bolas de neve.',
    preco: 200,
    chave: 'alexkid_skin_boneco_neve',
    tipo: 'unico',
  },
  {
    id: 'skin_menino_maluquinho',
    icone: '🍳',
    nome: 'Menino Maluquinho',
    descricao: 'Veste o Alex Kid com uma panela na cabeça e faz ele lançar panelas.',
    preco: 150,
    chave: 'alexkid_skin_menino_maluquinho',
    tipo: 'unico',
  },
  {
    id: 'skin_lampada',
    icone: '💡',
    nome: 'Leozinho',
    descricao:
      'Veste o Alex Kid com boné e blusa amarelos, lâmpada estampada no meio da camisa, short preto e cabelo preto com rosa, e faz ele lançar lâmpadas.',
    preco: 0,
    chave: 'alexkid_skin_lampada',
    tipo: 'unico',
    apenasAdmin: true,
  },
];

function itemVisivel(item) {
  return !item.apenasAdmin || ehAdmin(usuarioAtual);
}

function lerSaldo() {
  if (usuarioAtual) {
    return Math.max(0, parseInt(usuarioAtual.moedas, 10) || 0);
  }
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

function aplicarRemocaoUnicaAdmin() {
  if (!usuarioAtual || !ehAdmin(usuarioAtual)) return false;
  try {
    if (localStorage.getItem(REMOCAO_ADMIN_KEY) === '1') return false;
    const saldoAtual = Math.max(0, parseInt(usuarioAtual.moedas, 10) || 0);
    const novoSaldo = Math.max(0, saldoAtual - 10_000_000_000);
    usuarioAtual.moedas = novoSaldo;
    contas.atualizarConta(usuarioAtual);
    localStorage.setItem(MOEDAS_KEY, String(novoSaldo));
    localStorage.setItem(REMOCAO_ADMIN_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

function quantidadeDoItem(item) {
  if (item.tipo === 'contador' || item.tipo === 'usos') {
    return Math.max(0, parseInt(lerValor(item.chave), 10) || 0);
  }
  return lerValor(item.chave) === '1' ? 1 : 0;
}

function comprarItem(item) {
  if (!itemVisivel(item)) return;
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
    const novoSaldo = saldo - item.preco;
    if (usuarioAtual) {
      usuarioAtual.moedas = novoSaldo;
      contas.atualizarConta(usuarioAtual);
    }
    localStorage.setItem(MOEDAS_KEY, String(novoSaldo));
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
  } else if (item.preco === 0) {
    preco.textContent = 'Grátis';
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
  } else if (item.preco === 0) {
    botao.textContent = 'Adquirir grátis';
    botao.addEventListener('click', () => comprarItem(item));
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
  if (!itemVisivel(item)) return;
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
    (item) => itemVisivel(item) && item.id.startsWith('skin_') && quantidadeDoItem(item) >= 1,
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
    if (!itemVisivel(item)) continue;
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

function mostrarAvisoPortal(mensagem) {
  if (avisoContaPortal) avisoContaPortal.textContent = mensagem;
}

function limparAvisoPortal() {
  if (avisoContaPortal) avisoContaPortal.textContent = '';
}

function renderJogos() {
  if (!lista) {
    throw new Error('Elemento #lista-jogos não encontrado.');
  }
  lista.innerHTML = '';
  const visiveis = catalogoAtual.filter((jogo) => !jogo.oculto);
  if (visiveis.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'vazio';
    vazio.textContent =
      'Nenhum jogo disponível no momento.';
    lista.append(vazio);
    return;
  }
  for (const jogo of visiveis) {
    lista.append(criarCartao(jogo));
  }
}

function aplicarContaPortal() {
  const logado = !!usuarioAtual;
  const admin = logado && ehAdmin(usuarioAtual);
  document.body.classList.toggle('admin-ativo', admin);

  if (portaoJogos) portaoJogos.hidden = logado;
  if (conteudoLiberado) conteudoLiberado.hidden = !logado;
  if (perfilPortal) perfilPortal.hidden = !logado;
  if (cartaoContaLateral) cartaoContaLateral.hidden = logado;

  if (logado) {
    if (typeof usuarioAtual.moedas !== 'number') {
      let iniciais = 0;
      try {
        iniciais = Math.max(0, parseInt(localStorage.getItem(MOEDAS_KEY), 10) || 0);
      } catch {
        iniciais = 0;
      }
      usuarioAtual.moedas = iniciais;
      contas.atualizarConta(usuarioAtual);
    }
    try {
      localStorage.setItem(MOEDAS_KEY, String(Math.max(0, parseInt(usuarioAtual.moedas, 10) || 0)));
    } catch {
      // sem localStorage
    }
    const removeuDezBilhoes = aplicarRemocaoUnicaAdmin();
    if (perfilPortalNome) perfilPortalNome.textContent = usuarioAtual.apelido;
    if (perfilPortalApelido) perfilPortalApelido.textContent = admin ? 'Administrador' : 'Conta ativa';
    if (btnAmigos) {
      const recebidos = contas.listarPedidosRecebidos(usuarioAtual.apelido);
      btnAmigos.textContent = recebidos.length > 0 ? `👥 Amigos (${recebidos.length})` : '👥 Amigos';
    }
    if (btnAdmin) btnAdmin.hidden = !admin;
    if (!admin && painelAdmin) painelAdmin.hidden = true;
    if (btnAmigos) btnAmigos.hidden = false;
    renderJogos();
    renderLoja(
      removeuDezBilhoes
        ? 'Foram descontadas 10 bilhões de moedas da sua conta admin.'
        : '',
    );
  } else {
    if (lista) lista.innerHTML = '';
    if (listaShop) listaShop.innerHTML = '';
    if (saldoEl) saldoEl.textContent = '0';
    if (formContaPortal) formContaPortal.hidden = true;
    if (btnCriarConta) btnCriarConta.hidden = false;
    if (btnCriarContaLado) btnCriarContaLado.hidden = false;
    if (btnEntrarContaLado) btnEntrarContaLado.hidden = false;
    if (cartaoContaLateral) cartaoContaLateral.classList.remove('aberto');
    if (btnAdmin) btnAdmin.hidden = true;
    if (painelAdmin) painelAdmin.hidden = true;
    if (btnAmigos) btnAmigos.hidden = true;
    if (painelAmigos) painelAmigos.hidden = true;
    limparAvisoPortal();
  }
}

function abrirFormularioConta(modo = 'criar') {
  if (usuarioAtual) return;
  modoConta = modo;
  if (formContaPortal) formContaPortal.hidden = false;
  if (btnCriarConta) btnCriarConta.hidden = true;
  if (btnCriarContaLado) btnCriarContaLado.hidden = true;
  if (btnEntrarContaLado) btnEntrarContaLado.hidden = true;
  if (contaModoTitulo) {
    contaModoTitulo.textContent = modo === 'entrar' ? 'Entrar em uma conta' : 'Criar outra conta';
  }
  if (btnEntrarPortal) {
    btnEntrarPortal.textContent = modo === 'entrar' ? 'Entrar na conta' : 'Criar conta e jogar';
  }
  if (cartaoContaLateral) {
    cartaoContaLateral.classList.add('aberto');
    cartaoContaLateral.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (campoApelido) campoApelido.focus();
}

if (btnCriarConta) {
  btnCriarConta.addEventListener('click', abrirFormularioConta);
}

if (btnCriarContaLado) {
  btnCriarContaLado.addEventListener('click', () => abrirFormularioConta('criar'));
}
if (btnEntrarContaLado) {
  btnEntrarContaLado.addEventListener('click', () => abrirFormularioConta('entrar'));
}

if (formContaPortal) {
  formContaPortal.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparAvisoPortal();

    const apelido = campoApelido ? campoApelido.value : '';
    const nascimento = campoNascimento ? campoNascimento.value : '';
    const senha = campoSenha ? campoSenha.value : '';

    if (btnEntrarPortal) {
      btnEntrarPortal.disabled = true;
      btnEntrarPortal.textContent = 'Salvando...';
    }
    try {
      const resultado = await contas.criarOuEntrarConta({
        apelido,
        nascimento,
        senha,
      });
      if (!resultado.ok) {
        mostrarAvisoPortal(resultado.erro || 'Não foi possível criar a conta.');
        return;
      }
      usuarioAtual = resultado.conta;
      contas.definirContaAtiva(usuarioAtual);
      formContaPortal.reset();
      aplicarContaPortal();
      const tituloJogos = document.querySelector('#titulo-jogos');
      if (tituloJogos) tituloJogos.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      mostrarAvisoPortal('Não foi possível salvar a conta neste navegador.');
    } finally {
      if (btnEntrarPortal) {
        btnEntrarPortal.disabled = false;
        btnEntrarPortal.textContent = modoConta === 'entrar' ? 'Entrar na conta' : 'Criar conta e jogar';
      }
    }
  });
}

if (btnSairPortal) {
  btnSairPortal.addEventListener('click', () => {
    usuarioAtual = null;
    contas.limparContaAtiva();
    aplicarContaPortal();
  });
}

for (const campo of [campoApelido, campoNascimento, campoSenha]) {
  if (campo) campo.addEventListener('input', limparAvisoPortal);
}

if (campoNascimento) {
  const hoje = new Date();
  const isoHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  campoNascimento.max = isoHoje;
}

function mostrarAvisoAdmin(elemento, mensagem) {
  if (elemento) elemento.textContent = mensagem;
}

function moverJogoAdmin(indice, direcao) {
  const alvo = indice + direcao;
  if (alvo < 0 || alvo >= catalogoAdminTrabalho.length) return;
  const [item] = catalogoAdminTrabalho.splice(indice, 1);
  catalogoAdminTrabalho.splice(alvo, 0, item);
  renderAdminJogos();
}

function renderAdminJogos() {
  if (!listaAdminJogos) return;
  listaAdminJogos.innerHTML = '';
  if (catalogoAdminTrabalho.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'admin-vazio';
    vazio.textContent = 'Nenhum jogo no catálogo.';
    listaAdminJogos.append(vazio);
    return;
  }

  catalogoAdminTrabalho.forEach((jogo, indice) => {
    const card = document.createElement('div');
    card.className = 'admin-jogo' + (jogo.oculto ? ' oculto' : '');

    const topo = document.createElement('div');
    topo.className = 'admin-jogo-topo';

    const tituloInput = document.createElement('input');
    tituloInput.type = 'text';
    tituloInput.value = jogo.titulo || '';
    tituloInput.placeholder = 'Título';
    tituloInput.addEventListener('input', () => {
      jogo.titulo = tituloInput.value;
    });

    const botoes = document.createElement('div');
    botoes.className = 'admin-jogo-botoes';

    const btnSubir = document.createElement('button');
    btnSubir.type = 'button';
    btnSubir.textContent = '↑';
    btnSubir.title = 'Mover para cima';
    btnSubir.disabled = indice === 0;
    btnSubir.addEventListener('click', () => moverJogoAdmin(indice, -1));

    const btnDescer = document.createElement('button');
    btnDescer.type = 'button';
    btnDescer.textContent = '↓';
    btnDescer.title = 'Mover para baixo';
    btnDescer.disabled = indice === catalogoAdminTrabalho.length - 1;
    btnDescer.addEventListener('click', () => moverJogoAdmin(indice, 1));

    const btnRemover = document.createElement('button');
    btnRemover.type = 'button';
    btnRemover.textContent = '✕';
    btnRemover.title = 'Remover jogo';
    btnRemover.addEventListener('click', () => {
      catalogoAdminTrabalho.splice(indice, 1);
      renderAdminJogos();
    });

    botoes.append(btnSubir, btnDescer, btnRemover);
    topo.append(tituloInput, botoes);

    const linha = document.createElement('div');
    linha.className = 'admin-jogo-linha';

    const pastaInput = document.createElement('input');
    pastaInput.type = 'text';
    pastaInput.value = jogo.pasta || '';
    pastaInput.placeholder = 'Pasta';
    pastaInput.addEventListener('input', () => {
      jogo.pasta = pastaInput.value;
    });

    const checkLabel = document.createElement('label');
    checkLabel.className = 'admin-check';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !jogo.oculto;
    check.addEventListener('change', () => {
      jogo.oculto = !check.checked;
      card.classList.toggle('oculto', jogo.oculto);
    });
    checkLabel.append(check, document.createTextNode(' Mostrar no portal'));

    linha.append(pastaInput, checkLabel);

    const descInput = document.createElement('textarea');
    descInput.rows = 2;
    descInput.value = jogo.descricao || '';
    descInput.placeholder = 'Descrição';
    descInput.addEventListener('input', () => {
      jogo.descricao = descInput.value;
    });

    card.append(topo, linha, descInput);
    listaAdminJogos.append(card);
  });
}

function renderAdminItens() {
  if (!listaAdminItens) return;
  listaAdminItens.innerHTML = '';
  for (const item of ITENS_LOJA) {
    if (!itemVisivel(item)) continue;
    const quantidade = quantidadeDoItem(item);
    const linha = document.createElement('div');
    linha.className = 'admin-item';

    const nome = document.createElement('span');
    nome.className = 'admin-item-nome';
    nome.textContent = `${item.icone} ${item.nome}`;

    const status = document.createElement('span');
    status.className = 'admin-item-status' + (quantidade > 0 ? ' liberado' : '');
    status.textContent = quantidade > 0 ? `Liberado (${quantidade})` : 'Bloqueado';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-admin-item';
    if (item.tipo === 'unico' && quantidade > 0) {
      btn.textContent = '✔ Liberado';
      btn.disabled = true;
    } else {
      btn.textContent = 'Dar grátis';
      btn.addEventListener('click', () => darItemGratis(item));
    }

    linha.append(nome, status, btn);
    listaAdminItens.append(linha);
  }
}

function darItemGratis(item) {
  if (!ehAdmin(usuarioAtual)) return;
  try {
    const atual = quantidadeDoItem(item);
    if (item.tipo === 'contador') {
      localStorage.setItem(item.chave, String(atual + 1));
    } else if (item.tipo === 'usos') {
      localStorage.setItem(item.chave, String(item.usos || 1));
    } else {
      localStorage.setItem(item.chave, '1');
    }
    renderLoja();
    renderAdminItens();
    mostrarAvisoAdmin(avisoAdminItens, `${item.nome} concedido de graça!`);
  } catch {
    mostrarAvisoAdmin(avisoAdminItens, 'Não foi possível dar o item neste navegador.');
  }
}

function darTudoGratis() {
  if (!ehAdmin(usuarioAtual)) return;
  try {
    for (const item of ITENS_LOJA) {
      if (item.tipo === 'contador') {
        const atual = quantidadeDoItem(item);
        localStorage.setItem(item.chave, String(atual + 1));
      } else if (item.tipo === 'usos') {
        localStorage.setItem(item.chave, String(item.usos || 1));
      } else {
        localStorage.setItem(item.chave, '1');
      }
    }
    renderLoja();
    renderAdminItens();
    mostrarAvisoAdmin(avisoAdminItens, 'Todos os itens e skins foram liberados de graça!');
  } catch {
    mostrarAvisoAdmin(avisoAdminItens, 'Não foi possível dar os itens neste navegador.');
  }
}

function darMoedasParaJogador(alvoApelido, quantidade) {
  if (!ehAdmin(usuarioAtual)) {
    return { ok: false, erro: 'Apenas a conta admin pode dar moedas.' };
  }
  const chaveAlvo = contas.chaveConta(alvoApelido);
  if (!chaveAlvo) {
    return { ok: false, erro: 'Informe o apelido do jogador.' };
  }
  const lista = contas.lerContas();
  const alvo = lista[chaveAlvo];
  if (!alvo) {
    return { ok: false, erro: 'Jogador não encontrado neste navegador.' };
  }
  const total = Math.max(0, parseInt(alvo.moedas, 10) || 0) + quantidade;
  alvo.moedas = total;
  lista[chaveAlvo] = alvo;
  if (!contas.salvarContas(lista)) {
    return { ok: false, erro: 'Não foi possível salvar as moedas neste navegador.' };
  }
  if (usuarioAtual && contas.chaveConta(usuarioAtual.apelido) === chaveAlvo) {
    usuarioAtual.moedas = total;
    try {
      localStorage.setItem(MOEDAS_KEY, String(total));
    } catch {
      // sem localStorage
    }
    renderLoja();
  }
  return { ok: true, conta: alvo, total };
}

function quantidadeMoedasAdmin() {
  const valor = parseInt(adminMoedasQtd ? adminMoedasQtd.value : '', 10);
  if (!Number.isFinite(valor) || valor <= 0) {
    mostrarAvisoAdmin(avisoAdminItens, 'Informe uma quantidade de moedas maior que zero.');
    return 0;
  }
  return valor;
}

function limparConfirmacaoDoacao() {
  doacaoPendente = null;
  if (adminDoacaoConfirmar) adminDoacaoConfirmar.hidden = true;
  if (adminDoacaoTexto) adminDoacaoTexto.textContent = '';
}

function darMoedasParaMimAdmin() {
  if (!ehAdmin(usuarioAtual)) return;
  const quantidade = quantidadeMoedasAdmin();
  if (!quantidade) return;
  limparConfirmacaoDoacao();
  const resultado = darMoedasParaJogador(usuarioAtual.apelido, quantidade);
  if (!resultado.ok) {
    mostrarAvisoAdmin(avisoAdminItens, resultado.erro);
    return;
  }
  mostrarAvisoAdmin(
    avisoAdminItens,
    `Você ganhou ${quantidade} moedas! Total: ${resultado.total}.`,
  );
}

function renderAdminJogadoresSelect() {
  if (!adminMoedasJogadorSelect) return;
  const lista = contas.lerContas();
  const apelidos = Object.values(lista)
    .map((conta) => conta && conta.apelido)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  adminMoedasJogadorSelect.innerHTML = '';
  const primeira = document.createElement('option');
  primeira.value = '';
  primeira.textContent = apelidos.length
    ? 'Escolher jogador existente...'
    : 'Nenhum jogador cadastrado neste navegador';
  adminMoedasJogadorSelect.append(primeira);
  for (const apelido of apelidos) {
    const option = document.createElement('option');
    option.value = apelido;
    option.textContent = apelido;
    adminMoedasJogadorSelect.append(option);
  }
}

function pedirConfirmacaoDoacaoJogador() {
  if (!ehAdmin(usuarioAtual)) return;
  const quantidade = quantidadeMoedasAdmin();
  if (!quantidade) return;
  const apelidoAlvo = adminMoedasApelido ? adminMoedasApelido.value : '';
  if (!apelidoAlvo.trim()) {
    mostrarAvisoAdmin(avisoAdminItens, 'Digite ou escolha o apelido do jogador.');
    return;
  }
  const chaveAlvo = contas.chaveConta(apelidoAlvo);
  const lista = contas.lerContas();
  const alvo = lista[chaveAlvo];
  if (!alvo) {
    mostrarAvisoAdmin(
      avisoAdminItens,
      'Jogador não encontrado. A conta dele precisa existir neste navegador.',
    );
    if (adminMoedasApelido) adminMoedasApelido.focus();
    return;
  }
  doacaoPendente = { apelido: alvo.apelido, quantidade };
  if (adminDoacaoTexto) {
    adminDoacaoTexto.textContent = `Confirmar doação de ${quantidade} moedas para ${alvo.apelido}?`;
  }
  if (adminDoacaoConfirmar) {
    adminDoacaoConfirmar.hidden = false;
    adminDoacaoConfirmar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  mostrarAvisoAdmin(avisoAdminItens, 'Clique em Confirmar para concluir a doação.');
}

function confirmarDoacaoJogador() {
  if (!ehAdmin(usuarioAtual) || !doacaoPendente) return;
  const { apelido, quantidade } = doacaoPendente;
  const resultado = darMoedasParaJogador(apelido, quantidade);
  if (!resultado.ok) {
    mostrarAvisoAdmin(avisoAdminItens, resultado.erro);
    limparConfirmacaoDoacao();
    return;
  }
  limparConfirmacaoDoacao();
  if (adminMoedasApelido) adminMoedasApelido.value = '';
  mostrarAvisoAdmin(
    avisoAdminItens,
    `${resultado.conta.apelido} ganhou ${quantidade} moedas! Total: ${resultado.total}.`,
  );
}

function cancelarDoacaoJogador() {
  limparConfirmacaoDoacao();
  mostrarAvisoAdmin(avisoAdminItens, 'Doação cancelada.');
}

function mostrarAvisoAmigos(mensagem) {
  if (avisoAmigos) avisoAmigos.textContent = mensagem;
}

function recarregarContaAtual() {
  try {
    const atual = contas.contaAtiva();
    if (atual) usuarioAtual = atual;
  } catch {
    // mantém a conta em memória
  }
}

function apelidoDaChave(lista, chave, conta) {
  if (conta && conta.amigosApelidos && conta.amigosApelidos[chave]) {
    return conta.amigosApelidos[chave];
  }
  return lista[chave] && lista[chave].apelido ? lista[chave].apelido : chave;
}

function adicionarMensagemVazia(container, texto) {
  const p = document.createElement('p');
  p.className = 'admin-vazio';
  p.textContent = texto;
  container.append(p);
}

function criarLinhaAmigo(nome, acoes) {
  const linha = document.createElement('div');
  linha.className = 'amigo-item';

  const span = document.createElement('span');
  span.className = 'amigo-nome';
  span.textContent = nome;

  const divAcoes = document.createElement('div');
  divAcoes.className = 'amigo-acoes';

  for (const acao of acoes) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn-admin-item' + (acao.classe ? ` ${acao.classe}` : '');
    botao.textContent = acao.rotulo;
    botao.addEventListener('click', acao.aoClicar);
    divAcoes.append(botao);
  }

  linha.append(span, divAcoes);
  return linha;
}

function mostrarToastPortal(mensagem) {
  if (!toastPortal) return;
  toastPortal.textContent = mensagem;
  toastPortal.hidden = false;
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastPortal.hidden = true;
    toastTimeout = null;
  }, 4500);
}

function atualizarBotaoAmigos() {
  if (!btnAmigos) return;
  if (!usuarioAtual) {
    btnAmigos.textContent = '👥 Amigos';
    return;
  }
  const recebidos = contas.listarPedidosRecebidos(usuarioAtual.apelido);
  btnAmigos.textContent = recebidos.length > 0
    ? `👥 Amigos (${recebidos.length})`
    : '👥 Amigos';
}

function renderAmigos() {
  if (!painelAmigos || !usuarioAtual) return;
  const lista = contas.lerContas();
  const chaveAtual = contas.chaveConta(usuarioAtual.apelido);
  const conta = lista[chaveAtual] || {};
  const amigos = Array.isArray(conta.amigos) ? conta.amigos : [];
  const recebidos = contas.listarPedidosRecebidos(usuarioAtual.apelido);
  const enviados = contas.listarPedidosEnviados(usuarioAtual.apelido);

  if (amigosDisponiveis) {
    amigosDisponiveis.innerHTML = '';
    const apelidos = Object.keys(lista)
      .filter((chave) => chave !== chaveAtual && !amigos.includes(chave))
      .map((chave) => lista[chave] && lista[chave].apelido)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
    for (const apelido of apelidos) {
      const option = document.createElement('option');
      option.value = apelido;
      amigosDisponiveis.append(option);
    }
  }

  if (listaPedidosRecebidos) {
    listaPedidosRecebidos.innerHTML = '';
    if (recebidos.length === 0) {
      adicionarMensagemVazia(listaPedidosRecebidos, 'Nenhum pedido recebido.');
    } else {
      for (const pedido of recebidos) {
        listaPedidosRecebidos.append(criarLinhaAmigo(pedido.apelido, [
          {
            rotulo: 'Aceitar',
            classe: 'btn-amigo-aceitar',
            aoClicar: () => aceitarPedidoAmigoPortal(pedido.chave),
          },
          {
            rotulo: 'Recusar',
            classe: 'btn-amigo-recusar',
            aoClicar: () => recusarPedidoAmigoPortal(pedido.chave),
          },
        ]));
      }
    }
  }

  if (listaMeusAmigos) {
    listaMeusAmigos.innerHTML = '';
    if (amigos.length === 0) {
      adicionarMensagemVazia(listaMeusAmigos, 'Você ainda não tem amigos.');
    } else {
      for (const chave of amigos) {
        const apelido = apelidoDaChave(lista, chave, conta);
        listaMeusAmigos.append(criarLinhaAmigo(apelido, [
          {
            rotulo: 'Remover',
            classe: 'btn-amigo-recusar',
            aoClicar: () => removerAmigoPortal(apelido),
          },
        ]));
      }
    }
  }

  if (listaPedidosEnviados) {
    listaPedidosEnviados.innerHTML = '';
    if (enviados.length === 0) {
      adicionarMensagemVazia(listaPedidosEnviados, 'Nenhum pedido enviado.');
    } else {
      for (const pedido of enviados) {
        listaPedidosEnviados.append(criarLinhaAmigo(pedido.apelido, [
          {
            rotulo: 'Cancelar',
            classe: 'btn-amigo-recusar',
            aoClicar: () => cancelarPedidoEnviadoPortal(pedido.chave),
          },
        ]));
      }
    }
  }

  atualizarBotaoAmigos();
}

function adicionarAmigoPortal() {
  if (!usuarioAtual) return;
  const apelido = amigoApelido ? amigoApelido.value : '';
  const resultado = contas.enviarPedidoAmizade(usuarioAtual.apelido, apelido);
  if (!resultado.ok) {
    mostrarAvisoAmigos(resultado.erro || 'Não foi possível enviar o pedido de amizade.');
    return;
  }
  if (amigoApelido) amigoApelido.value = '';
  recarregarContaAtual();
  renderAmigos();
  mostrarAvisoAmigos(`Pedido de amizade enviado para ${resultado.apelido}! Aguardando a pessoa aceitar.`);
}

function aceitarPedidoAmigoPortal(chaveSolicitante) {
  if (!usuarioAtual) return;
  const resultado = contas.aceitarPedidoAmizade(usuarioAtual.apelido, chaveSolicitante);
  if (!resultado.ok) {
    mostrarAvisoAmigos(resultado.erro || 'Não foi possível aceitar o pedido.');
    return;
  }
  recarregarContaAtual();
  renderAmigos();
  mostrarAvisoAmigos(`${resultado.apelido} agora é seu amigo!`);
}

function recusarPedidoAmigoPortal(chaveSolicitante) {
  if (!usuarioAtual) return;
  const resultado = contas.recusarPedidoAmizade(usuarioAtual.apelido, chaveSolicitante);
  if (!resultado.ok) {
    mostrarAvisoAmigos(resultado.erro || 'Não foi possível recusar o pedido.');
    return;
  }
  recarregarContaAtual();
  renderAmigos();
  mostrarAvisoAmigos(`Pedido de ${resultado.apelido} recusado.`);
}

function cancelarPedidoEnviadoPortal(chaveAlvo) {
  if (!usuarioAtual) return;
  const resultado = contas.cancelarPedidoAmizadeEnviado(usuarioAtual.apelido, chaveAlvo);
  if (!resultado.ok) {
    mostrarAvisoAmigos(resultado.erro || 'Não foi possível cancelar o pedido.');
    return;
  }
  recarregarContaAtual();
  renderAmigos();
  mostrarAvisoAmigos(`Pedido para ${resultado.apelido} cancelado.`);
}

function removerAmigoPortal(amigoApelidoAlvo) {
  if (!usuarioAtual) return;
  const resultado = contas.removerAmigoAmizade(usuarioAtual.apelido, amigoApelidoAlvo);
  if (!resultado.ok) {
    mostrarAvisoAmigos(resultado.erro || 'Não foi possível remover o amigo.');
    return;
  }
  recarregarContaAtual();
  renderAmigos();
  mostrarAvisoAmigos(`${resultado.apelido} foi removido da sua lista de amigos.`);
}

function abrirPainelAmigos() {
  if (!usuarioAtual || !painelAmigos) return;
  if (painelAdmin) painelAdmin.hidden = true;
  mostrarAvisoAmigos('');
  renderAmigos();
  painelAmigos.hidden = false;
  painelAmigos.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

if (btnAmigos) {
  btnAmigos.addEventListener('click', () => {
    if (!painelAmigos) return;
    if (painelAmigos.hidden) abrirPainelAmigos();
    else painelAmigos.hidden = true;
  });
}
if (btnFecharAmigos) {
  btnFecharAmigos.addEventListener('click', () => {
    if (painelAmigos) painelAmigos.hidden = true;
  });
}
if (btnEnviarAmizade) {
  btnEnviarAmizade.addEventListener('click', adicionarAmigoPortal);
}
if (amigoApelido) {
  amigoApelido.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      adicionarAmigoPortal();
    }
  });
}

function abrirPainelAdmin() {
  if (!ehAdmin(usuarioAtual) || !painelAdmin) return;
  if (painelAmigos) painelAmigos.hidden = true;
  limparConfirmacaoDoacao();
  catalogoAdminTrabalho = clonarCatalogo(catalogoAtual);
  renderAdminJogos();
  renderAdminJogadoresSelect();
  renderAdminItens();
  mostrarAvisoAdmin(avisoAdminJogos, '');
  mostrarAvisoAdmin(avisoAdminItens, '');
  painelAdmin.hidden = false;
  painelAdmin.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function adicionarJogoAdmin() {
  if (!ehAdmin(usuarioAtual)) return;
  if (!adminNovoTitulo || !adminNovaPasta) return;
  const titulo = adminNovoTitulo.value.trim();
  const pasta = adminNovaPasta.value.trim();
  const descricao = adminNovaDescricao ? adminNovaDescricao.value.trim() : '';
  if (!titulo || !pasta) {
    mostrarAvisoAdmin(avisoAdminJogos, 'Informe o título e a pasta do jogo.');
    return;
  }
  const base = pasta.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || `jogo-${Date.now()}`;
  let id = base;
  let contador = 2;
  while (catalogoAdminTrabalho.some((jogo) => jogo.id === id)) {
    id = `${base}-${contador}`;
    contador += 1;
  }
  catalogoAdminTrabalho.push({
    id,
    titulo,
    descricao: descricao || 'Jogo adicionado pela administração.',
    pasta,
    oculto: false,
  });
  adminNovoTitulo.value = '';
  adminNovaPasta.value = '';
  if (adminNovaDescricao) adminNovaDescricao.value = '';
  renderAdminJogos();
  mostrarAvisoAdmin(avisoAdminJogos, 'Jogo adicionado. Clique em Salvar mudanças para aplicar.');
}

function salvarCatalogoAdmin() {
  if (!ehAdmin(usuarioAtual)) return;
  const limpo = catalogoAdminTrabalho
    .filter((jogo) => jogo.titulo && jogo.titulo.trim() && jogo.pasta && jogo.pasta.trim())
    .map((jogo) => ({
      id: jogo.id || `jogo-${Date.now()}`,
      titulo: jogo.titulo.trim(),
      descricao: (jogo.descricao || '').trim(),
      pasta: jogo.pasta.trim(),
      oculto: !!jogo.oculto,
    }));
  catalogoAdminTrabalho = limpo;
  catalogoAtual = limpo.map((jogo) => ({ ...jogo }));
  try {
    localStorage.setItem(CATALOGO_KEY, JSON.stringify(catalogoAtual));
    mostrarAvisoAdmin(avisoAdminJogos, 'Mudanças salvas!');
  } catch {
    mostrarAvisoAdmin(avisoAdminJogos, 'Não foi possível salvar no navegador.');
  }
  renderAdminJogos();
  renderJogos();
}

function restaurarCatalogoAdmin() {
  if (!ehAdmin(usuarioAtual)) return;
  try {
    localStorage.removeItem(CATALOGO_KEY);
  } catch {
    // sem localStorage
  }
  catalogoAtual = clonarCatalogo(jogos);
  catalogoAdminTrabalho = clonarCatalogo(jogos);
  renderAdminJogos();
  renderJogos();
  mostrarAvisoAdmin(avisoAdminJogos, 'Catálogo original restaurado.');
}

if (btnAdmin) {
  btnAdmin.addEventListener('click', () => {
    if (!painelAdmin) return;
    if (painelAdmin.hidden) abrirPainelAdmin();
    else painelAdmin.hidden = true;
  });
}
if (btnFecharAdmin) {
  btnFecharAdmin.addEventListener('click', () => {
    if (painelAdmin) painelAdmin.hidden = true;
  });
}
if (btnAdminAddJogo) btnAdminAddJogo.addEventListener('click', adicionarJogoAdmin);
if (btnSalvarCatalogo) btnSalvarCatalogo.addEventListener('click', salvarCatalogoAdmin);
if (btnRestaurarCatalogo) btnRestaurarCatalogo.addEventListener('click', restaurarCatalogoAdmin);
if (btnAdminTudo) btnAdminTudo.addEventListener('click', darTudoGratis);
if (btnAdminMoedasEu) btnAdminMoedasEu.addEventListener('click', darMoedasParaMimAdmin);
if (btnAdminMoedasJogador) btnAdminMoedasJogador.addEventListener('click', pedirConfirmacaoDoacaoJogador);
if (btnAdminConfirmarDoacao) btnAdminConfirmarDoacao.addEventListener('click', confirmarDoacaoJogador);
if (btnAdminCancelarDoacao) btnAdminCancelarDoacao.addEventListener('click', cancelarDoacaoJogador);
if (adminMoedasQtd) adminMoedasQtd.addEventListener('input', limparConfirmacaoDoacao);
if (adminMoedasApelido) adminMoedasApelido.addEventListener('input', limparConfirmacaoDoacao);
if (adminMoedasJogadorSelect) {
  adminMoedasJogadorSelect.addEventListener('change', () => {
    if (adminMoedasJogadorSelect.value && adminMoedasApelido) {
      adminMoedasApelido.value = adminMoedasJogadorSelect.value;
    }
    limparConfirmacaoDoacao();
  });
}

window.addEventListener('hashchange', () => {
  if (window.location.hash === '#criar-conta') abrirFormularioConta('criar');
});

const contaRestaurada = contas.contaAtiva();
if (contaRestaurada) usuarioAtual = contaRestaurada;
aplicarContaPortal();
if (!usuarioAtual && window.location.hash === '#criar-conta') {
  abrirFormularioConta('criar');
}

window.addEventListener('storage', () => {
  const chaveAnterior = usuarioAtual ? contas.chaveConta(usuarioAtual.apelido) : null;
  const amigosAnteriores = usuarioAtual && Array.isArray(usuarioAtual.amigos)
    ? new Set(usuarioAtual.amigos)
    : new Set();
  const pedidosAnteriores = usuarioAtual
    ? new Set(contas.listarPedidosRecebidos(usuarioAtual.apelido).map((p) => p.chave))
    : new Set();
  const ativa = contas.contaAtiva();
  usuarioAtual = ativa || null;
  aplicarContaPortal();
  if (usuarioAtual) {
    const chaveAtual = contas.chaveConta(usuarioAtual.apelido);
    if (chaveAnterior && chaveAtual === chaveAnterior) {
      const lista = contas.lerContas();
      const contaAtual = lista[chaveAtual] || usuarioAtual;
      const novos = (Array.isArray(contaAtual.amigos) ? contaAtual.amigos : [])
        .filter((chave) => !amigosAnteriores.has(chave));
      if (novos.length > 0) {
        const nomes = novos.map((chave) => (
          (contaAtual.amigosApelidos && contaAtual.amigosApelidos[chave])
          || (lista[chave] && lista[chave].apelido)
          || chave
        ));
        mostrarToastPortal(`🔔 Novo amigo: ${nomes.join(', ')}!`);
      }
      const pedidosAtuais = contas.listarPedidosRecebidos(usuarioAtual.apelido);
      const novosPedidos = pedidosAtuais.filter((p) => !pedidosAnteriores.has(p.chave));
      if (novosPedidos.length > 0) {
        mostrarToastPortal(`🔔 Pedido de amizade de ${novosPedidos.map((p) => p.apelido).join(', ')}!`);
      }
    }
  }
  if (usuarioAtual && painelAmigos && !painelAmigos.hidden) {
    renderAmigos();
  }
});
