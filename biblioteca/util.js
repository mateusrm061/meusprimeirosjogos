export function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

export function interpolar(inicio, fim, fator) {
  return inicio + (fim - inicio) * fator;
}
