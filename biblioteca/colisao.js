export function retangulosColidem(a, b) {
  return (
    a.x < b.x + b.largura &&
    a.x + a.largura > b.x &&
    a.y < b.y + b.altura &&
    a.y + a.altura > b.y
  );
}

export function pontoDentroRetangulo(ponto, retangulo) {
  return (
    ponto.x >= retangulo.x &&
    ponto.x <= retangulo.x + retangulo.largura &&
    ponto.y >= retangulo.y &&
    ponto.y <= retangulo.y + retangulo.altura
  );
}

export function distanciaEntre(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function circulosColidem(a, b) {
  return distanciaEntre(a, b) <= a.raio + b.raio;
}
