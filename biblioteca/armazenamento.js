export function criarArmazenamento(prefixo = 'meusprimeirosjogos') {
  const memoria = new Map();

  function montarChave(chave) {
    return `${prefixo}:${chave}`;
  }

  function temLocalStorage() {
    try {
      const teste = '__teste__';
      window.localStorage.setItem(teste, teste);
      window.localStorage.removeItem(teste);
      return true;
    } catch {
      return false;
    }
  }

  const disponivel = typeof window !== 'undefined' && temLocalStorage();

  function salvar(chave, valor) {
    const serializado = JSON.stringify(valor);
    if (disponivel) {
      try {
        window.localStorage.setItem(montarChave(chave), serializado);
        return true;
      } catch {
        return false;
      }
    }
    memoria.set(chave, serializado);
    return true;
  }

  function ler(chave, padrao = null) {
    try {
      const valor = disponivel
        ? window.localStorage.getItem(montarChave(chave))
        : memoria.get(chave);
      return valor === null || valor === undefined ? padrao : JSON.parse(valor);
    } catch {
      return padrao;
    }
  }

  function remover(chave) {
    if (disponivel) {
      window.localStorage.removeItem(montarChave(chave));
    } else {
      memoria.delete(chave);
    }
  }

  function limpar() {
    if (!disponivel) {
      memoria.clear();
      return;
    }
    const chaves = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const chave = window.localStorage.key(i);
      if (chave?.startsWith(`${prefixo}:`)) chaves.push(chave);
    }
    for (const chave of chaves) window.localStorage.removeItem(chave);
  }

  return { salvar, ler, remover, limpar };
}
