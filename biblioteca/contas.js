// Contas de jogador: salvas no localStorage deste navegador.
export const CONTAS_KEY = 'mpj_contas_v1';
export const CONTA_ATIVA_KEY = 'mpj_conta_ativa';
const CONTAS_LEGADAS_KEY = 'faltas_barreira_contas_v1';
const CONTA_ATIVA_LEGADA_KEY = 'faltas_barreira_conta_ativa';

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

export function nomeValido(nome) {
  const texto = String(nome || '').trim();
  if (texto.length < 2 || texto.length > 40) return false;
  return /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[ '-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(texto);
}

export function apelidoValido(apelido) {
  const texto = String(apelido || '').trim();
  if (texto.length < 3 || texto.length > 20) return false;
  return /^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(texto);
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
  return typeof senha === 'string' && senha.length >= 4 && senha.length <= 64;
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
    return contas[chave] || null;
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

export async function criarOuEntrarConta({ nome, apelido, nascimento, senha }) {
  const nomeLimpo = String(nome || '').trim().replace(/\s+/g, ' ');
  const apelidoLimpo = String(apelido || '').trim();

  if (!nomeValido(nomeLimpo)) {
    return { ok: false, erro: 'Informe seu nome (2 a 40 letras, sem números).' };
  }
  if (!apelidoValido(apelidoLimpo)) {
    return { ok: false, erro: 'O apelido precisa ter de 3 a 20 letras, sem espaços.' };
  }
  if (!nascimentoValido(nascimento)) {
    return { ok: false, erro: 'Informe o dia em que você nasceu.' };
  }
  if (!senhaValida(senha)) {
    return { ok: false, erro: 'A senha precisa ter entre 4 e 64 caracteres.' };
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
    if (!existente.nome) {
      existente.nome = nomeLimpo;
      contas[chave] = existente;
      salvarContas(contas);
    }
    return { ok: true, conta: existente };
  }

  const salt = gerarSalt();
  const senhaHash = await hashSenha(senha, salt);
  const novaConta = {
    nome: nomeLimpo,
    apelido: apelidoLimpo,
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
    return { ok: false, erro: 'Não foi possível salvar a conta neste navegador.' };
  }
  return { ok: true, conta: novaConta };
}
