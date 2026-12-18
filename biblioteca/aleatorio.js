export function realAleatorio(minimo = 0, maximo = 1) {
  return minimo + Math.random() * (maximo - minimo);
}

export function inteiroAleatorio(minimo, maximo) {
  const min = Math.ceil(minimo);
  const max = Math.floor(maximo);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function escolher(lista) {
  if (!lista.length) return undefined;
  return lista[inteiroAleatorio(0, lista.length - 1)];
}

export function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = inteiroAleatorio(0, i);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function probabilidade(valor) {
  return Math.random() < valor;
}
