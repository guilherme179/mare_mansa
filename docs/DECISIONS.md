# Decisões técnicas

## 1. Three.js (e não Babylon.js)

| Critério | Three.js | Babylon.js |
| --- | --- | --- |
| Facilidade | API pequena; mais coisas montadas à mão | Mais pronto para jogos, mais a aprender |
| Câmera isométrica | Ortográfica + controle próprio | `ArcRotateCamera` ortográfica, também simples |
| Performance | Suficiente | Suficiente |
| Cenas | Grafo de cena; o resto é nosso | Gerenciamento mais completo |
| Iluminação e materiais | Bons, fáceis de estender com shader | Bons, com editor de nós |
| Animações | `AnimationMixer` para glTF | Sistema mais rico |
| Expansão | Ecossistema grande | Física, GUI e inspector integrados |

**Escolha:** Three.js. A arte é procedural, a água é um shader próprio e a interface é HTML, então os subsistemas extras do Babylon teriam pouco uso agora. **Custo aceito:** seleção de objetos e gerenciamento de estados de cena serão escritos por nós. Reavaliar se surgir necessidade de física ou de um editor visual.

## 2. Sem framework de interface

HTML/CSS puro atende um HUD pequeno. Reavaliar quando houver inventário interativo, lojas e arrastar-e-soltar.

## 3. Modelos procedurais

Sem dependência de assets ou licenças e com estilo consistente. O limite é a riqueza de detalhe e de animação de personagens; glTF entra quando isso for necessário.

## 4. Câmera própria em vez de `OrbitControls`

A vila não gira, o movimento é limitado em um retângulo alinhado à tela e o zoom segue o cursor. A matemática fica em funções puras testadas.

## 5. Interface de persistência assíncrona desde já

`localStorage` hoje, HTTP depois, sem mudar os consumidores. Ver a ressalva sobre autoridade do servidor em `ARCHITECTURE.md`.

## 6. Sem backend, banco ou autenticação nesta etapa

Nada no protótipo precisa deles.

## 7. npm como gerenciador de pacotes

Já vem com o Node e dispensa configuração.

## 8. Testes com `playwright-core` + Edge

Verifica o que teste unitário não vê (WebGL, controles, console) sem baixar navegadores. A aparência continua exigindo olhar as capturas.

## 9. MVP nos níveis 1–10

Defumador liberado no nível 8, para a cadeia completa caber no MVP. Os marcos do GDD (seção 6.1) continuam valendo para o jogo completo.

## 10. Relógio do navegador até a Fase 5

Até o servidor existir, as expedições usam o relógio do cliente, que pode ser burlado. Aceito para validar a diversão. Condição: as regras de `gameplay/` recebem o instante atual e o sorteio como parâmetros, para migrar ao servidor sem reescrita. Se houver teste público com progresso que precise valer, a Fase 5 vem antes.

## 11. Minigame de barra e peixe

A primeira versão (barra de tensão) foi avaliada em jogo como apenas "legalzinha". Trocada, a pedido, pelo esquema popularizado por Stardew Valley: manter o peixe dentro de uma barra que sobe ao segurar e cai ao soltar. Só a mecânica serve de referência; arte e código são próprios. A raridade define velocidade do peixe; a espécie, o temperamento; o nível do jogador, o tamanho da barra.

## 12. Função de cada construção

O GDD exige utilidade. O Mercado libera encomendas (a venda direta continua na barraca desde o começo), o Armazém leva o estoque de 30 para 90, a Peixaria faz filé e o Defumador faz defumado. Com o estoque cheio não se pesca nem se recolhe expedição, mas nada é perdido. Produtos mantêm espécie e qualidade.

## 13. Horta e Cozinha para dar motivo de voltar

O simulador (`npm run simulate`) mostrou o conteúdo acabando em 2 a 9 dias, conforme o ritmo. A horta tem tempos de 2 minutos a 8 horas, para cada visita encontrar algo pronto, e nada murcha: ausência não é punida. Os pratos juntam peixe, colheita e, nos melhores, Peixaria e Defumador, então a pesca vale mais. A despensa não disputa espaço com o estoque de peixe.

Na mesma medição, o barco sozinho dava cerca de metade da experiência. Cada peixe de expedição passou a valer 20% da XP do pescado à mão (a descoberta de espécie continua inteira), e os níveis 11 a 15 ficaram mais espaçados. Os níveis 1 a 10 não mudaram, para ninguém perder nível.

## 14. Reformas como destino das moedas

O simulador mostrou centenas de milhares de moedas paradas depois do nível 10. As reformas somam 24 obras e cerca de 700 mil moedas, com duração de 10 minutos, 2 horas e 8 horas. A construção segue funcionando no nível antigo durante a obra: parar a produção puniria quem investe.

Reforma dá pouca experiência (1% do preço). Como estoque, lotes e encomendas maiores também rendem XP, os níveis 12 a 15 ficaram mais espaçados. Pelo simulador, todas as reformas terminam entre o dia 24 e o dia 56, conforme o ritmo; antes, o conteúdo acabava entre o dia 14 e o dia 32.

## 15. Enfeites livres

O jogador escolhe lugar e ângulo e pode repetir peças, até 80 na vila (limite para o celular). Mudar de lugar é grátis e devolver paga o preço inteiro: decorar é experimentar, e errar não pode custar nada.

A Pousada passou a contar tipos diferentes, até 10, e não a quantidade. Com cópias livres, encher a vila de pedrinhas seria a melhor renda do jogo.

As peças caras (de 4 a 60 mil moedas, dos níveis 10 a 15) são metas de longo prazo. Pelo simulador, reformas e enfeites somados terminam entre o dia 27 e o dia 60, conforme o ritmo.

## 16. Áreas novas em vez de uma ilha que cresce

A ilha já nasce do tamanho final, com três áreas cobertas de mata. Assim o relevo, a água e a sombra são calculados uma vez só, e quem joga vê desde o primeiro dia aonde a vila pode chegar. Abrir custa moedas e horas de limpeza, que correm com o jogo fechado.

As áreas (30, 80 e 180 mil moedas, nos níveis 11, 13 e 16), as quatro construções novas e as reformas delas dão destino às moedas que sobravam. No simulador, juntando dinheiro para cada área, a terceira abre no dia 26 (2 visitas de 45 min) ou no dia 37 (3 de 10 min); com 2 visitas de 5 min, a segunda abre no dia 35. No dia 60 sobram de 9 a 45 mil moedas, contra até 1,4 milhão antes.

Os níveis 16 a 20 pedem mais experiência a cada passo, e a experiência de uma obra tem teto: sem ele, o Observatório daria sozinho 15 mil XP. Os níveis 1 a 15 não mudaram.

## 17. Amizade diária sem cobrança

Cada morador aceita um presente e uma conversa por dia. É um motivo pequeno para voltar amanhã, e quem falta não perde nada: não há sequência de dias, contagem regressiva nem coração que esvazia.

Os gostos não aparecem em lista: o morador solta dicas na conversa até o jogador acertar. As histórias falam de desacelerar e de uma vila que volta a ter gente, que é o tom do jogo.

As ajudas são pequenas (de 5% a 20%) e começam no terceiro coração. No simulador, que dá presente a todos todos os dias e já conhece os gostos, a amizade completa leva de 28 a 30 dias em qualquer ritmo de jogo e rende cerca de 120 XP por dia. Uma pessoa deve levar mais.

## 18. Festas que voltam em vez de eventos que acabam

O calendário tem nove festas por ano, com no máximo dois meses entre uma e outra. O que o jogador não completou fica guardado e continua no ano seguinte: perder uma festa adia o enfeite, não o apaga. No simulador, a festa se completa entre o 2º e o 4º dia de quem visita um pouco por dia, e ela dura de 13 a 21.

A partir do nível 3, os pedidos só usam peixes da costa rasa e o que o nível já libera. Pagam o dobro do valor, mas somam pouca experiência.

## 19. Cinco mares, um cenário por vez

Cada mar tem espécies próprias, abre com uma carta náutica e pede viagens mais longas do barco. Encomendas, pratos e festas nunca pedem peixe épico, lendário ou de mar fechado. No simulador, o álbum completo passou a levar de 47 a 53 dias para quem joga 30 minutos por dia ou mais.

A cena fica longe da ilha, no mesmo mundo, em vez de trocar tudo: a água, a luz e o barco são os mesmos, e a volta é imediata.

## 20. O servidor repete ações, não recebe saves

Mandar o save inteiro seria mais simples, e qualquer um poderia mandar um save inventado. Mandar cada clique e esperar a resposta deixaria o jogo lento e o prenderia à internet. Como as regras já eram puras, o navegador joga sozinho e o servidor repete depois. O preço é a disciplina: toda mudança passa por `gameplay/perform.ts`, e sorteio e relógio nunca ficam escondidos.

O save fica em uma coluna `json`, não `jsonb`: a comparação usa um resumo do texto, e o `jsonb` muda a ordem das chaves.

## 21. Conta sem e-mail

Pedir e-mail exigiria um serviço de envio e guardaria um dado pessoal só para o caso raro da senha esquecida. A conta tem nome da vila, senha e um código de recuperação. Quem perde os dois não recupera a conta, e a tela avisa isso.

A amizade vale assim que alguém digita o código do outro: passar o código já é o convite. Não há mensagens de texto entre jogadores, então não há o que moderar.

## 22. Uma ilha larga, com ruas de verdade

A primeira ilha era uma cruz: o miolo redondo com três braços. Os prédios ficavam colados e as trilhas eram riscos retos entre eles. A nova é uma terra só, larga, com quase o dobro da distância entre construções. São três fileiras, cada uma com a sua rua na frente, um anel em volta da vila e uma avenida do cais ao bosque. As áreas novas viraram faixas dos lados e do fundo, então abrir uma delas alarga a vila em vez de criar um lugar à parte.

Cada terreno tem um pátio de terra e uma entrada até a rua, inclusive os vazios: dá para ver onde se constrói sem ler nada.

Os terrenos mantiveram os nomes, então nenhuma construção mudou de dono ou de vizinho. Os enfeites acompanham o que tinham por perto; o que não couber volta para a loja pelo preço inteiro.

## 23. Estradas que melhoram de uma vez

O piso vale para a ilha inteira, em vez de trecho por trecho: são três decisões grandes, com um antes e depois visível, e não dezenas de compras miúdas. Cascalho, paralelepípedo e calçadão custam 2,5 mil, 35 mil e 200 mil moedas, nos níveis 6, 12 e 16. As encomendas passam a pagar 5%, 10% e 15% a mais, e os moradores andam mais depressa.

A experiência é de 1% do preço, como nas reformas. No simulador, a terceira área abre no dia 30 (2 visitas de 45 min) ou no dia 35 (3 de 10 min), quase como antes, e o paralelepípedo chega entre o dia 27 e o dia 37. Em 45 dias ninguém chegou ao calçadão: é a meta mais longa das três.

## 24. Pescar em primeira pessoa

Escolher o mar era uma aba, lançar era outra, e a troca de lugar acontecia atrás de uma cortina. Agora a primeira coisa do painel é a carta: toca-se no lugar e em "Pescar aqui". O barco navega na carta (2,3 segundos, um toque apressa) e chega à cena, e a câmera desce até os olhos de quem pesca. Na mesma viagem, lançar de novo não repete nada disso.

Antes da câmera, vê-se o boneco: no cais, ou na proa do barco que chega. A câmera entra nele, e a vara das mãos só sobe quando ele já saiu de vista, para nunca haver duas.

"Pescar mais" só devolve a vara à mão. Já foi um gesto só com o lance, e quem apenas confirmava o peixe soltava a linha sem querer. A barra de força aparece meio segundo depois, e só um toque novo conta. Um alvo na água mostra onde a boia vai cair.

A força do lance é habilidade sem castigo: soltar na faixa dourada chama o peixe mais cedo, e qualquer outro lance funciona igual ao de antes. O peixe continua sorteado pelas regras, no momento em que a linha sai, e o servidor não precisa saber da força.

São 18 moldes para as 30 espécies, em vez de um modelo para cada. O peixe que se aproxima é da espécie sorteada, então a silhueta já é uma pista para quem conhece o mar.
