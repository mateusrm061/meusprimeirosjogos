// Contas de jogador: salvas no localStorage deste navegador.
export const CONTAS_KEY = 'mpj_contas_v1';
export const CONTA_ATIVA_KEY = 'mpj_conta_ativa';
const CONTAS_LEGADAS_KEY = 'faltas_barreira_contas_v1';
const CONTA_ATIVA_LEGADA_KEY = 'faltas_barreira_conta_ativa';
const PEDIDOS_AMIZADE_PENDENTES_KEY = 'mpj_pedidos_amizade_pendentes_v1';

export function lerContas() {
  try {
    let contas = {};
    try {
      const bruto = localStorage.getItem(CONTAS_KEY);
      const dados = bruto ? JSON.parse(bruto) : null;
      if (dados && typeof dados === 'object' && !Array.isArray(dados)) {
        contas = dados;
      }
    } catch {
      contas = {};
    }

    // Migra contas antigas do Faltas com Barreira, se existirem.
    try {
      const brutoAntigo = localStorage.getItem(CONTAS_LEGADAS_KEY);
      if (brutoAntigo) {
        const antigas = JSON.parse(brutoAntigo);
        if (antigas && typeof antigas === 'object' && !Array.isArray(antigas)) {
          let mudou = false;
          for (const chave of Object.keys(antigas)) {
            if (!contas[chave]) {
              contas[chave] = { ...antigas[chave] };
              if (!contas[chave].nome) contas[chave].nome = '';
              mudou = true;
            }
          }
          if (mudou) salvarContas(contas);
        }
      }
    } catch {
      // ignora dados antigos inválidos
    }

    return contas;
  } catch {
    return {};
  }
}

export function salvarContas(contas) {
  try {
    localStorage.setItem(CONTAS_KEY, JSON.stringify(contas));
    return true;
  } catch {
    return false;
  }
}

export function chaveConta(apelido) {
  return String(apelido || '').trim().toLocaleLowerCase('pt-BR');
}

const PALAVROES = [
  'merda', 'merdas', 'porra', 'porras', 'caralho', 'caralhos',
  'foda', 'fodas', 'foder', 'foderam', 'fodido', 'fodida', 'fodidos', 'fodidas',
  'fode', 'fodem', 'fodendo', 'fodase',
  'bosta', 'bostas', 'cacete', 'cacetes', 'buceta', 'bucetas', 'boceta', 'bocetas',
  'xoxota', 'xoxotas', 'piroca', 'pirocas', 'pica', 'picas', 'piru', 'pirus',
  'rola', 'rolas', 'pinto', 'pintos', 'punheta', 'punhetas',
  'cu', 'cus', 'bunda', 'bundas', 'peido', 'peidos',
  'arrombado', 'arrombada', 'arrombados', 'arrombadas',
  'viado', 'viada', 'viados', 'viadas', 'veado', 'veados',
  'bicha', 'bichas', 'boiola', 'boiolas', 'marica', 'maricas',
  'puta', 'putas', 'puto', 'putos', 'putaria', 'putarias', 'putona', 'putonas',
  'corno', 'cornos', 'cornuda', 'cornudo', 'cornudas', 'cornudos',
  'escroto', 'escrota', 'escrotos', 'escrotas',
  'otario', 'otaria', 'otarios', 'otarias', 'imbecil', 'imbecis',
  'idiota', 'idiotas', 'babaca', 'babacas', 'canalha', 'canalhas',
  'vagabundo', 'vagabunda', 'vagabundos', 'vagabundas',
  'safado', 'safada', 'safados', 'safadas', 'tarado', 'tarada', 'tarados', 'taradas',
  'desgracado', 'desgracada', 'desgracados', 'desgracadas',
  'estupro', 'estuprar', 'estuprador', 'estupradora',
];

function normalizarParaBusca(texto) {
  let resultado = '';
  for (let i = 0; i < texto.length; i += 1) {
    const ch = texto[i];
    let base = ch;
    try {
      base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    } catch {
      base = ch.toLowerCase();
    }
    if (base.length !== 1) base = ch.toLowerCase();
    resultado += base;
  }
  return resultado;
}

export function censurarPalavroes(texto) {
  const original = String(texto || '');
  if (!original) return original;
  const normalizado = normalizarParaBusca(original);
  const lista = PALAVROES.map((palavra) => palavra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const padrao = new RegExp(`\\b(?:${lista.join('|')})\\b`, 'g');
  let resultado = original;
  let encontrado;
  while ((encontrado = padrao.exec(normalizado)) !== null) {
    const inicio = encontrado.index;
    const tamanho = encontrado[0].length;
    resultado = resultado.slice(0, inicio) + '#'.repeat(tamanho) + resultado.slice(inicio + tamanho);
  }
  return resultado;
}

export function nomeValido(nome) {
  const texto = String(nome || '').trim();
  if (texto.length < 2 || texto.length > 40) return false;
  return /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[ '-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(texto);
}

export function apelidoValido(apelido) {
  return String(apelido || '').trim().length > 0;
}

export function nascimentoValido(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(valor || ''))) return false;
  const [ano, mes, dia] = String(valor).split('-').map(Number);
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

export function senhaValida(senha) {
  return typeof senha === 'string' && senha.length >= 1;
}

export function gerarSalt() {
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

export async function hashSenha(senha, salt) {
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

export function contaAtiva() {
  try {
    let chave = localStorage.getItem(CONTA_ATIVA_KEY);
    if (!chave) {
      const chaveLegada = localStorage.getItem(CONTA_ATIVA_LEGADA_KEY);
      if (chaveLegada) {
        chave = chaveLegada;
        localStorage.setItem(CONTA_ATIVA_KEY, chave);
      }
    }
    if (!chave) return null;
    const contas = lerContas();
    const conta = contas[chave];
    if (!conta) return null;
    const pediuBatman = garantirPedidoBatman(chave);
    if (pediuBatman) {
      const atualizadas = lerContas();
      return atualizadas[chave] || conta;
    }
    return conta;
  } catch {
    return null;
  }
}

export function definirContaAtiva(conta) {
  try {
    localStorage.setItem(CONTA_ATIVA_KEY, chaveConta(conta.apelido));
    return true;
  } catch {
    return false;
  }
}

export function limparContaAtiva() {
  try {
    localStorage.removeItem(CONTA_ATIVA_KEY);
    localStorage.removeItem(CONTA_ATIVA_LEGADA_KEY);
  } catch {
    // sem localStorage
  }
}

export function atualizarConta(conta) {
  if (!conta || !conta.apelido) return false;
  const contas = lerContas();
  const chave = chaveConta(conta.apelido);
  if (!contas[chave]) return false;
  contas[chave] = { ...contas[chave], ...conta };
  return salvarContas(contas);
}

function garantirCamposAmizade(conta) {
  if (!Array.isArray(conta.amigos)) conta.amigos = [];
  if (!conta.amigosApelidos || typeof conta.amigosApelidos !== 'object' || Array.isArray(conta.amigosApelidos)) {
    conta.amigosApelidos = {};
  }
}

function lerPedidosAmizadePendentes() {
  try {
    const bruto = localStorage.getItem(PEDIDOS_AMIZADE_PENDENTES_KEY);
    const dados = bruto ? JSON.parse(bruto) : {};
    if (dados && typeof dados === 'object' && !Array.isArray(dados)) {
      for (const chave of Object.keys(dados)) {
        const valor = dados[chave];
        if (Array.isArray(valor)) {
          dados[chave] = { apelido: chave, solicitantes: valor.slice() };
        } else if (!valor || typeof valor !== 'object' || !Array.isArray(valor.solicitantes)) {
          delete dados[chave];
        } else if (!valor.apelido) {
          valor.apelido = chave;
        }
      }
      return dados;
    }
  } catch {
    // ignora dados inválidos
  }
  return {};
}

function salvarPedidosAmizadePendentes(pedidos) {
  try {
    localStorage.setItem(PEDIDOS_AMIZADE_PENDENTES_KEY, JSON.stringify(pedidos));
    return true;
  } catch {
    return false;
  }
}

export function enviarPedidoAmizade(remetenteApelido, destinoApelido) {
  const apelidoLimpo = censurarPalavroes(String(destinoApelido || '')).trim();
  const chaveRemetente = chaveConta(remetenteApelido);
  const chaveDestino = chaveConta(apelidoLimpo);
  if (!chaveDestino) return { ok: false, erro: 'Informe o apelido do jogador.' };
  if (chaveRemetente === chaveDestino) {
    return { ok: false, erro: 'Você não pode pedir amizade para você mesmo.' };
  }
  const lista = lerContas();
  const remetente = lista[chaveRemetente];
  const destino = lista[chaveDestino];
  if (!remetente) return { ok: false, erro: 'Conta atual não encontrada.' };
  garantirCamposAmizade(remetente);
  if (remetente.amigos.includes(chaveDestino)) {
    return { ok: false, erro: 'Vocês já são amigos.' };
  }

  const pedidos = lerPedidosAmizadePendentes();
  const entradaDestino = pedidos[chaveDestino];
  if (entradaDestino && Array.isArray(entradaDestino.solicitantes)
    && entradaDestino.solicitantes.includes(chaveRemetente)) {
    return { ok: false, erro: 'Você já enviou um pedido de amizade para esse jogador.' };
  }
  const entradaRemetente = pedidos[chaveRemetente];
  if (entradaRemetente && Array.isArray(entradaRemetente.solicitantes)
    && entradaRemetente.solicitantes.includes(chaveDestino)) {
    return {
      ok: false,
      erro: 'Esse jogador já te enviou um pedido. Aceite nos pedidos recebidos.',
    };
  }

  const apelidoDestino = (destino && destino.apelido) || apelidoLimpo;
  const entrada = entradaDestino && Array.isArray(entradaDestino.solicitantes)
    ? entradaDestino
    : { apelido: apelidoDestino, solicitantes: [] };
  if (!entrada.apelido) entrada.apelido = apelidoDestino;
  entrada.solicitantes.push(chaveRemetente);
  pedidos[chaveDestino] = entrada;
  if (!salvarPedidosAmizadePendentes(pedidos)) {
    return { ok: false, erro: 'Não foi possível enviar o pedido neste navegador.' };
  }
  return { ok: true, apelido: entrada.apelido };
}

export function listarPedidosRecebidos(usuarioApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const pedidos = lerPedidosAmizadePendentes();
  const entrada = pedidos[chaveUsuario];
  if (!entrada || !Array.isArray(entrada.solicitantes)) return [];
  const lista = lerContas();
  return entrada.solicitantes
    .map((chave) => ({
      chave,
      apelido: (lista[chave] && lista[chave].apelido) || chave,
    }))
    .sort((a, b) => a.apelido.localeCompare(b.apelido, 'pt-BR'));
}

export function listarPedidosEnviados(usuarioApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const pedidos = lerPedidosAmizadePendentes();
  const enviados = [];
  for (const chaveAlvo of Object.keys(pedidos)) {
    const entrada = pedidos[chaveAlvo];
    if (entrada && Array.isArray(entrada.solicitantes)
      && entrada.solicitantes.includes(chaveUsuario)) {
      enviados.push({
        chave: chaveAlvo,
        apelido: entrada.apelido || chaveAlvo,
      });
    }
  }
  return enviados.sort((a, b) => a.apelido.localeCompare(b.apelido, 'pt-BR'));
}

export function aceitarPedidoAmizade(usuarioApelido, solicitanteChaveOuApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const chaveSolicitante = chaveConta(solicitanteChaveOuApelido);
  const pedidos = lerPedidosAmizadePendentes();
  const entrada = pedidos[chaveUsuario];
  if (!entrada || !Array.isArray(entrada.solicitantes)
    || !entrada.solicitantes.includes(chaveSolicitante)) {
    return { ok: false, erro: 'Pedido de amizade não encontrado.' };
  }
  const lista = lerContas();
  const usuario = lista[chaveUsuario];
  const solicitante = lista[chaveSolicitante];
  if (!usuario) return { ok: false, erro: 'Conta atual não encontrada.' };
  if (!solicitante) {
    entrada.solicitantes = entrada.solicitantes.filter((chave) => chave !== chaveSolicitante);
    if (entrada.solicitantes.length === 0) delete pedidos[chaveUsuario];
    else pedidos[chaveUsuario] = entrada;
    salvarPedidosAmizadePendentes(pedidos);
    return { ok: false, erro: 'A conta de quem enviou o pedido não existe mais.' };
  }
  garantirCamposAmizade(usuario);
  garantirCamposAmizade(solicitante);
  if (!usuario.amigos.includes(chaveSolicitante)) {
    usuario.amigos.push(chaveSolicitante);
  }
  usuario.amigosApelidos[chaveSolicitante] = solicitante.apelido || chaveSolicitante;
  if (!solicitante.amigos.includes(chaveUsuario)) {
    solicitante.amigos.push(chaveUsuario);
  }
  solicitante.amigosApelidos[chaveUsuario] = usuario.apelido || chaveUsuario;
  lista[chaveUsuario] = usuario;
  lista[chaveSolicitante] = solicitante;
  if (!salvarContas(lista)) {
    return { ok: false, erro: 'Não foi possível salvar a amizade neste navegador.' };
  }
  entrada.solicitantes = entrada.solicitantes.filter((chave) => chave !== chaveSolicitante);
  if (entrada.solicitantes.length === 0) delete pedidos[chaveUsuario];
  else pedidos[chaveUsuario] = entrada;
  salvarPedidosAmizadePendentes(pedidos);
  return { ok: true, apelido: solicitante.apelido || chaveSolicitante };
}

export function recusarPedidoAmizade(usuarioApelido, solicitanteChaveOuApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const chaveSolicitante = chaveConta(solicitanteChaveOuApelido);
  const pedidos = lerPedidosAmizadePendentes();
  const entrada = pedidos[chaveUsuario];
  if (!entrada || !Array.isArray(entrada.solicitantes)
    || !entrada.solicitantes.includes(chaveSolicitante)) {
    return { ok: false, erro: 'Pedido de amizade não encontrado.' };
  }
  const lista = lerContas();
  const solicitante = lista[chaveSolicitante];
  const apelido = (solicitante && solicitante.apelido) || chaveSolicitante;
  entrada.solicitantes = entrada.solicitantes.filter((chave) => chave !== chaveSolicitante);
  if (entrada.solicitantes.length === 0) delete pedidos[chaveUsuario];
  else pedidos[chaveUsuario] = entrada;
  if (!salvarPedidosAmizadePendentes(pedidos)) {
    return { ok: false, erro: 'Não foi possível recusar o pedido.' };
  }
  return { ok: true, apelido };
}

export function cancelarPedidoAmizadeEnviado(usuarioApelido, alvoChaveOuApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const chaveAlvo = chaveConta(alvoChaveOuApelido);
  const pedidos = lerPedidosAmizadePendentes();
  const entrada = pedidos[chaveAlvo];
  if (!entrada || !Array.isArray(entrada.solicitantes)
    || !entrada.solicitantes.includes(chaveUsuario)) {
    return { ok: false, erro: 'Pedido de amizade não encontrado.' };
  }
  const apelido = entrada.apelido || chaveAlvo;
  entrada.solicitantes = entrada.solicitantes.filter((chave) => chave !== chaveUsuario);
  if (entrada.solicitantes.length === 0) delete pedidos[chaveAlvo];
  else pedidos[chaveAlvo] = entrada;
  if (!salvarPedidosAmizadePendentes(pedidos)) {
    return { ok: false, erro: 'Não foi possível cancelar o pedido.' };
  }
  return { ok: true, apelido };
}

function garantirPedidoBatman(chaveUsuario) {
  if (!chaveUsuario || chaveUsuario === 'batman') return false;
  const lista = lerContas();
  const batman = lista.batman;
  const usuario = lista[chaveUsuario];
  if (!batman || !usuario) return false;
  garantirCamposAmizade(usuario);
  if (usuario.pediuBatman) return false;
  if (usuario.amigos.includes('batman')) return false;
  const pedidos = lerPedidosAmizadePendentes();
  const entrada = pedidos.batman;
  const jaPendente = entrada && Array.isArray(entrada.solicitantes)
    && entrada.solicitantes.includes(chaveUsuario);
  if (!jaPendente) {
    const resultado = enviarPedidoAmizade(usuario.apelido || chaveUsuario, batman.apelido || 'Batman');
    if (!resultado.ok) return false;
  }
  usuario.pediuBatman = true;
  lista[chaveUsuario] = usuario;
  salvarContas(lista);
  return true;
}

export function removerAmigoAmizade(usuarioApelido, amigoApelido) {
  const chaveUsuario = chaveConta(usuarioApelido);
  const chaveAmigo = chaveConta(amigoApelido);
  const lista = lerContas();
  const usuario = lista[chaveUsuario];
  const amigo = lista[chaveAmigo];
  if (!usuario) {
    return { ok: false, erro: 'Conta atual não encontrada.' };
  }
  garantirCamposAmizade(usuario);
  const apelido = (usuario.amigosApelidos[chaveAmigo])
    || (amigo && amigo.apelido)
    || String(amigoApelido || chaveAmigo);
  usuario.amigos = usuario.amigos.filter((chave) => chave !== chaveAmigo);
  delete usuario.amigosApelidos[chaveAmigo];
  lista[chaveUsuario] = usuario;
  if (amigo) {
    garantirCamposAmizade(amigo);
    amigo.amigos = amigo.amigos.filter((chave) => chave !== chaveUsuario);
    delete amigo.amigosApelidos[chaveUsuario];
    lista[chaveAmigo] = amigo;
  }
  if (!salvarContas(lista)) {
    return { ok: false, erro: 'Não foi possível remover o amigo neste navegador.' };
  }
  return { ok: true, apelido };
}

export async function criarOuEntrarConta({ apelido, nascimento, senha }) {
  const apelidoOriginal = String(apelido || '');

  if (!apelidoValido(apelidoOriginal)) {
    return { ok: false, erro: 'Informe um apelido.' };
  }
  const apelidoLimpo = censurarPalavroes(apelidoOriginal);
  if (!nascimentoValido(nascimento)) {
    return { ok: false, erro: 'Informe o dia em que você nasceu.' };
  }
  if (!senhaValida(senha)) {
    return { ok: false, erro: 'Informe a senha da conta.' };
  }

  const contas = lerContas();
  const chave = chaveConta(apelidoLimpo);
  const existente = contas[chave];

  if (existente) {
    if (existente.nascimento !== nascimento) {
      return {
        ok: false,
        erro: 'Esse apelido já existe, mas a data de nascimento não confere.',
      };
    }
    const hash = await hashSenha(senha, existente.salt || '');
    if (hash !== existente.senhaHash) {
      return { ok: false, erro: 'Senha incorreta para esse apelido.' };
    }
    garantirPedidoBatman(chave);
    const atualizada = lerContas()[chave] || existente;
    return { ok: true, conta: atualizada };
  }

  const salt = gerarSalt();
  const senhaHash = await hashSenha(senha, salt);
  const novaConta = {
    apelido: apelidoLimpo,
    nascimento,
    salt,
    senhaHash,
    recorde: 0,
    totalGols: 0,
    partidas: 0,
    moedas: 0,
    criadoEm: Date.now(),
  };
  contas[chave] = novaConta;
  if (!salvarContas(contas)) {
    return { ok: false, erro: 'Não foi possível salvar a conta neste navegador.' };
  }
  garantirPedidoBatman(chave);
  const criada = lerContas()[chave] || novaConta;
  return { ok: true, conta: criada };
}
