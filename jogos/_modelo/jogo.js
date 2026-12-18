import {
  criarMotor,
  criarEntrada,
  limitar,
} from '../../biblioteca/index.js';

const LARGURA = 800;
const ALTURA = 600;

const canvas = document.querySelector('#tela');

if (!canvas) {
  throw new Error('Canvas #tela não encontrado.');
}

const entrada = criarEntrada(canvas, { largura: LARGURA, altura: ALTURA });

const jogador = {
  x: LARGURA / 2 - 20,
  y: ALTURA / 2 - 20,
  tamanho: 40,
  velocidade: 280,
};

let pausado = false;
entrada.aoPressionar('KeyP', () => {
  pausado = !pausado;
});

const motor = criarMotor({
  canvas,
  largura: LARGURA,
  altura: ALTURA,
  atualizar(delta) {
    if (pausado) return;

    let direcaoX = 0;
    let direcaoY = 0;

    if (entrada.pressionada('ArrowLeft') || entrada.pressionada('KeyA')) {
      direcaoX -= 1;
    }
    if (entrada.pressionada('ArrowRight') || entrada.pressionada('KeyD')) {
      direcaoX += 1;
    }
    if (entrada.pressionada('ArrowUp') || entrada.pressionada('KeyW')) {
      direcaoY -= 1;
    }
    if (entrada.pressionada('ArrowDown') || entrada.pressionada('KeyS')) {
      direcaoY += 1;
    }

    if (direcaoX !== 0 && direcaoY !== 0) {
      const fator = Math.SQRT1_2;
      direcaoX *= fator;
      direcaoY *= fator;
    }

    jogador.x = limitar(
      jogador.x + direcaoX * jogador.velocidade * delta,
      0,
      LARGURA - jogador.tamanho,
    );
    jogador.y = limitar(
      jogador.y + direcaoY * jogador.velocidade * delta,
      0,
      ALTURA - jogador.tamanho,
    );
  },
  desenhar(contexto) {
    contexto.fillStyle = '#050914';
    contexto.fillRect(0, 0, LARGURA, ALTURA);

    contexto.fillStyle = '#38bdf8';
    contexto.fillRect(
      jogador.x,
      jogador.y,
      jogador.tamanho,
      jogador.tamanho,
    );

    if (pausado) {
      contexto.fillStyle = 'rgb(5 9 20 / 65%)';
      contexto.fillRect(0, 0, LARGURA, ALTURA);
      contexto.fillStyle = '#e6ecff';
      contexto.font = 'bold 48px system-ui, sans-serif';
      contexto.textAlign = 'center';
      contexto.textBaseline = 'middle';
      contexto.fillText('Pausado', LARGURA / 2, ALTURA / 2);
    }
  },
});

motor.iniciar();
