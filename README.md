# Meus Primeiros Jogos

Coleção de jogos feitos para rodar direto no navegador (HTML, CSS e JavaScript),
compartilhando uma biblioteca genérica entre todos eles.

## Estrutura

```text
.
├── index.html              # Portal com a lista de jogos
├── portal.js               # Renderiza o catálogo de jogos
├── estilo.css              # Estilos do portal
├── biblioteca/             # Código compartilhado entre os jogos
│   ├── index.js            # Exporta tudo o que a biblioteca oferece
│   ├── motor.js            # Loop principal + gerenciamento de canvas
│   ├── entrada.js          # Teclado e ponteiro/touch
│   ├── colisao.js          # Colisões e distâncias
│   ├── aleatorio.js        # Números aleatórios e embaralhamento
│   ├── armazenamento.js    # Persistência com localStorage
│   ├── util.js             # Funções utilitárias (limitar, interpolar...)
│   └── estilo-base.css     # Estilos base compartilhados
└── jogos/
    ├── catalogo.js         # Lista de jogos exibida no portal
    ├── _modelo/            # Modelo para criar novos jogos
    └── <nome-do-jogo>/     # Uma pasta para cada jogo
```

## Publicação

O portal é publicado automaticamente pelo GitHub Pages a partir da branch `main`:

<https://mateusrm061.github.io/meusprimeirosjoaogs/>

## Como rodar localmente

Na pasta raiz do projeto:

```bash
python3 -m http.server 8080
```

Depois abra <http://localhost:8080> no navegador.

Também funciona com qualquer servidor estático (VS Code Live Server, `npx serve`, etc).
Abrir os arquivos direto com `file://` não é recomendado porque os módulos ES
precisam ser servidos por HTTP.

## Como criar um jogo novo

1. Copie a pasta `jogos/_modelo` para `jogos/<nome-do-jogo>`.
2. Edite `index.html` e `jogo.js` do novo jogo.
3. Registre o jogo em `jogos/catalogo.js`:

```js
export const jogos = [
  {
    id: 'pong',
    titulo: 'Pong',
    descricao: 'O clássico jogo de raquete e bola.',
    pasta: 'pong',
  },
];
```

4. Acesse pelo portal ou diretamente em `/jogos/<nome-do-jogo>/`.

## Biblioteca

Importe o que precisar dentro de qualquer jogo:

```js
import {
  criarMotor,
  criarEntrada,
  retangulosColidem,
  inteiroAleatorio,
  criarArmazenamento,
  limitar,
} from '../../biblioteca/index.js';
```

### Principais APIs

- `criarMotor({ canvas, largura, altura, atualizar, desenhar })`: cria o loop de
  atualização e desenho com `requestAnimationFrame`, já tratando
  `devicePixelRatio`. Retorna `{ iniciar, parar, contexto, ... }`.
- `criarEntrada(canvas, { largura, altura })`: acompanha teclas e ponteiro.
  - `entrada.pressionada('ArrowLeft')`
  - `entrada.aoPressionar('Space', callback)`
  - `entrada.ponteiro` com `x`, `y`, `dentro`, `pressionado`
  - `entrada.destruir()` para remover os listeners
- `retangulosColidem`, `circulosColidem`, `pontoDentroRetangulo`,
  `distanciaEntre`: utilidades de colisão/geometria.
- `inteiroAleatorio`, `realAleatorio`, `escolher`, `embaralhar`, `probabilidade`.
- `criarArmazenamento(prefixo)`: salvar/ler dados no `localStorage`
  (`salvar`, `ler`, `remover`, `limpar`).
- `limitar`, `interpolar`: utilidades matemáticas.
