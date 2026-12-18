import { jogos } from './jogos/catalogo.js';

const lista = document.querySelector('#lista-jogos');

function criarCartao(jogo) {
  const link = document.createElement('a');
  link.className = 'cartao-jogo';
  link.href = `./jogos/${encodeURIComponent(jogo.pasta)}/`;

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
