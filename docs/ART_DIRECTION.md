# Direção de arte

## Ideia central

Uma maquete viva: pequena, ensolarada, artesanal. Dá vontade de aproximar e olhar os detalhes.

## Princípios

1. **Formas arredondadas:** cantos chanfrados, copas em bolhas, nada de aresta viva sem motivo.
2. **Feito à mão:** tábuas, telhas e tons alternados; pequenas irregularidades.
3. **Silhueta legível:** cada construção se reconhece de longe pela cor do telhado ou toldo.
4. **Movimento suave:** água, barco, folhas, fumaça, gaivotas. Nada pisca ou corre.
5. **Luz quente:** sol amarelado, preenchimento azul-céu, sombras suaves.

## Paleta (fonte: `src/config/palette.ts`)

| Uso | Cores |
| --- | --- |
| Mar | `#6FDBD0` raso, `#1D7F9F` fundo, `#F4FFFB` espuma |
| Terra | `#86C25A` grama, `#F2D59A` areia, `#CFA56A` caminho |
| Madeira | `#D99E63`, `#B9794A`, `#7A4B32` |
| Destaques | `#D9644A` telhado, `#2F9C95` turquesa, `#F5BD45` amarelo |
| Interface | `#FFF6E0` papel, `#A9693F` borda, `#4A3326` texto |

## Composição

Mar na frente, vila no centro, mata ao fundo. O cais conduz o olhar; o farol fecha a direita.

## Horta

Cada planta se reconhece pela silhueta e por uma cor só dela: tomate vermelho na estaca, florzinha branca do coentro, raiz da mandioca na terra, limão amarelo-esverdeado, coco marrom sob a copa. Os verdes são mais claros que os das árvores. A planta pronta respira e balança devagar; não há aviso piscando.

## Assets

Tudo é procedural e original, gerado em código: não há modelos, texturas, fontes nem imagens de terceiros. A fonte é a do sistema e os ícones são SVG escritos para o projeto.

Ao adotar modelos externos, preferir glTF com licença CC0 (por exemplo Kenney ou Quaternius), registrar origem e licença aqui e conferir se combinam com a paleta. Nunca usar material extraído de jogos comerciais.

## Miniaturas dos painéis

SVG próprio em `src/ui/thumbs/`, `buildingIcon.ts` e `fishIcon.ts`, com as cores da paleta. Todas seguem as mesmas regras: quadro de 64 × 64, sol no alto à esquerda, contorno marrom de 1,6, lado direito na sombra e um pedaço de chão ou mar embaixo do que fica na vila. Precisam ser reconhecidas a 46 px sem o nome. Não usar `id` dentro do SVG: a mesma figura aparece várias vezes na página.

## Referências de qualidade

Jogos casuais de gerenciamento modernos com 3D estilizado, apenas como régua de acabamento e legibilidade.

## Texto da interface

Escrever como gente fala: frases curtas e ligadas por palavras ("Traz 3 peixes em 1:00 min"). Não encadear informações com pontos medianos (·), travessões ou setas, que dão cara de texto gerado.
