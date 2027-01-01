# Foguete 4 All

App pessoal, de acesso restrito, para aprender um jogo de tabuleiro de exploração espacial jogando sozinho. Este repositório tem só o código; mapa, imagens e textos das cartas ficam num repositório privado.

- `motor/`: as regras, sem tela e sem dependências. A partida é determinística: `{config, respostas}` refaz tudo, e é isso que se guarda. `nucleo` (perguntas, sorteio, desfazer), `mapa` (espaços e rotas), `regua` (combustível), `viagem` (o que um passo custa, por que não dá, procura de rotas), `diamonds` (Space Diamonds), `dica` (destinos sugeridos; também joga sozinho, para medir o ritmo). Para a campanha (Race for Glory e, depois, o Core): `voo` (net thrust, burns, pouso, viagens de vários anos), `campanha` (stacks, ações livres, operações, pontos) e `guia` (o conselheiro, que também joga sozinho). Cada módulo é uma camada por cima do `core`: `m1`, `m2`, `futuros`, `politica`, `m4`, `banco` e `exodo` (o Exodus completo), ligadas em `modulos`.
- `jogo.js` e `tela/`: a tela. `quadro` (o que os jogos têm em comum), `mapa` (canvas), `busca` (a lupa: lugares pelo nome e filtros), `burns` (a conta dos burns de uma viagem), `viagem` (a nave andando devagar e a conta no painel), `diamonds` e `campanha` (cada jogo), `textos` e `textos-campanha` (as explicações), `inicio`, `util`.
- `partidas.js`: as partidas, na conta (`f4_partidas`, no Firestore) e no aparelho. As regras do banco ficam em `mk_catalogo/firestore.rules`. `novidades.js`: uma entrada por versão publicada.
- `nucleo.js` e `conta.js`: leitura dos dados privados e login, o mesmo do Cavaleiro Mago.

Mudou uma regra de modo que partidas guardadas não se refaçam? Some 1 em `VERSAO`, no `motor/diamonds.js` ou no `motor/campanha.js`.

## Ler uma partida pelo ID

Toda partida tem um ID e um endereço, `https://foguete-4-all.web.app/#p/<id>`, que abre direto nela. O ID aparece também na tela da partida e na lista. Quando alguém mandar o ID ou o endereço, comece por aqui, antes de perguntar o que aconteceu:

```
node ferramentas/partidas.mjs                 # as mais recentes
node ferramentas/partidas.mjs <id>            # como está agora: naves, cartas, pontos, opções, e o que não dá, com o porquê
node ferramentas/partidas.mjs <id> diario     # tudo o que aconteceu, com cada escolha
```

A ferramenta só lê, com a conta do robô de ajuda, e refaz a partida com o motor deste repositório.

## Testar e publicar

```
npm test
PLAYWRIGHT=/pasta/node_modules/playwright node testes/navegador.mjs [pasta das fotos]   # SO=sail,explica roda só essas partes
./publicar.sh
```

Os testes precisam de `h4all_catalogo_dados` ao lado. Mudou algum `.js` ou `.css`? Some 1 no `?v=` do `index.html` e ponha a entrada em `novidades.js`.
