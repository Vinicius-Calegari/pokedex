# Prismadex

Pokédex de cartas holográficas com os 1025 Pokémon.

**No ar:** https://vinicius-calegari.github.io/prismadex/

![Prismadex](public/previa.jpg)

## O que tem

- **Carta 3D** (Three.js) com frente, verso e espessura: gira arrastando, com o mouse ou inclinando o celular.
- **Um desenho para cada um dos 18 tipos**, escrito em GLSL: labaredas, raios, escamas, névoa, colmeia e por aí vai.
- Lendários e míticos com moldura dourada.
- Verso com o gráfico de atributos, linha de evolução animada (o Eevee se abre em oito), versão shiny e o som de cada um.
- Busca por nome ou número e filtros por tipo, geração e raridade.
- Link direto para qualquer carta (`?p=25`), teclado (← → Esc), modo claro e escuro.

## Decisões técnicas

- **Uma carta 3D por vez.** Mil cenas WebGL travariam o celular; a grade usa só CSS, e o Three.js é carregado quando a primeira carta é aberta.
- **Índice pronto, detalhes sob demanda.** `scripts/gerar-dados.mjs` monta um JSON de 40 KB com todos os Pokémon em uma consulta. Atributos e evolução vêm da PokéAPI ao abrir a carta.
- **Sem servidor.** É um site estático.
- Respeita a preferência por menos movimento e, sem WebGL, mostra a ilustração no lugar da carta.

## Rodar no seu computador

```bash
npm install
npm run dev
```

`npm test` roda os testes da lógica e `npm run dados` atualiza o índice.

## Créditos

Projeto de fã, sem fins comerciais. Pokémon é marca da Nintendo, Game Freak e Creatures. Dados, ilustrações e sons: [PokéAPI](https://pokeapi.co).
