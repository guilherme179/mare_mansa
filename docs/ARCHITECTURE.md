# Arquitetura

## Visão geral

```
main.ts ─► app/Game (composição)
             ├─ core/Store<SaveData> ◄─ gameplay (regras puras)
             │        ├─► ui (HUD HTML/CSS)
             │        ├─► services/SaveRepository ─► localStorage (sem conta)
             │        └─► services/Cloud ─► /api ─► server (com conta)
             └─ render/SceneRenderer ─► scenes/VillageScene ─► entities
```

## Regras de dependência

- `gameplay`, `data`, `world` e `shared` não importam Three.js nem DOM.
- `ui` não conhece Three.js; fala com a câmera por `HudActions`.
- `render` e `entities` não conhecem a interface nem a persistência.
- Só `app/Game` conecta as camadas.
- Ajustes de layout, câmera, cores e ondas ficam em `config/`. Catálogos ficam em `data/`. As dimensões internas de cada modelo ficam no próprio arquivo do modelo.

## Gameplay

- `gameplay/fishing.ts`: máquina de estados pura (viagem, mira, linha no ar, espera, fisgada, briga, fim). O passo recebe `dt`, a entrada e a fonte de sorteio.
- `gameplay/expedition.ts`: recebe o instante atual e a semente. O resultado é determinado na partida.
- `gameplay/market.ts` e `catch.ts`: venda, captura, XP e coleção.
- `gameplay/construction.ts`, `production.ts` e `orders.ts`: obras, lotes de produção e pedidos, sempre com o instante atual como parâmetro. O conteúdo de um pedido é derivado do número sequencial.
- Terrenos em `config/world.ts` (`lots`); `entities/Lots` desenha cada um e oferece volumes de clique, lidos por `SceneRenderer.pick`.
- Balanceamento de produção em `config/production.ts`; receitas em `data/recipes.ts`.
- Um save ilegível é copiado para `mare-mansa:save:backup` antes de ser substituído.
- `gameplay/tutorial.ts`: o passo atual é derivado do progresso; o save só guarda se o tutorial é novo, está em andamento ou acabou. `ui/Guide` mostra a fala e destaca onde tocar.
- `gameplay/upgrades.ts`, `goals.ts` e `unlocks.ts`: melhorias, enfeites, metas e o que cada nível libera, a partir dos catálogos em `data/`.
- A interface dos painéis fica em `ui/panels/`, um arquivo por botão da barra. Tudo passa por `card()`: em linha ou, com `tile`, em vitrine. Os estilos ficam em `ui/styles/`: `base` (cores, fontes, botões), `hud`, `drawer` (painéis) e `views` (pesca, enfeites, amigos).
- `audio/Sound.ts`: a música é sintetizada com Web Audio; mar, gaivotas e efeitos são gravações CC0 em `public/sounds`. `app/soundEvents.ts` liga mudanças do save e da pesca aos efeitos.
- `config/village.ts`: a planta da vila. Pontos (`NODES`) ligados por ruas viram curvas suaves (`world/curves.ts`), usadas no desenho do chão, nas folgas e no passeio dos moradores (`walk`). `config/world.ts` acrescenta sozinho a entrada até cada porta e o pátio de cada terreno.
- `gameplay/roads.ts`: piso das estradas, um só para a ilha inteira, do 1 ao 4. O save guarda o nível de destino e o fim da obra, como nas reformas. Preços e efeitos em `config/roads.ts`. Save na versão 13, que também mudou a ilha: `services/resettle.ts` leva cada enfeite para perto do vizinho que ele tinha.
- `gameplay/shop.ts` (iscas) e `restaurant.ts` (peixe do dia).
- `gameplay/garden.ts`, `kitchen.ts` e `pantry.ts`: canteiros, fogões e despensa. Os horários de plantio e preparo ficam no save, então tudo cresce com o jogo fechado. `app/plotViews.ts` traduz a horta para a cena. 
- `gameplay/renovation.ts`: níveis das construções. O save guarda o nível de destino e o fim da reforma; `levelOf` devolve o nível em uso, então ninguém precisa abrir o jogo para concluir a obra. Preços e efeitos ficam em `config/buildingLevels.ts`. Os dois campos são opcionais, por isso a versão do save não mudou.
- `gameplay/decorating.ts`: onde um enfeite cabe, compra, mudança e devolução. Cada tipo diz em `feet` (`data/decorations.ts`) onde toca o chão; só isso ocupa lugar. `app/DecoratingController` guarda a peça na mão do jogador e recebe o arrasto por `IsoCameraController.onGrab`; nada vai para o save antes de confirmar. Save na versão 8: cada enfeite guarda tipo, posição e giro.
- `gameplay/areas.ts`: áreas novas da ilha. `SaveData.areas` guarda só quando o mato acaba de sair; sem a chave, a área não foi comprada. `areaAt` (`config/areas.ts`) diz a que área pertence um ponto. O relevo é o mesmo desde o começo: abrir uma área só tira a mata (`entities/Wilds`), pinta as trilhas e libera terrenos, enfeites e passeios dos moradores. Save na versão 9.
- `gameplay/friendship.ts`: amizade. O dia vira à meia-noite de Brasília (`dayOf`), e só um dia posterior ao último presente libera outro. `perk` dá a fração da ajuda de cada morador, usada em encomendas, cozinha, horta, obras, expedição e raridade dos peixes. Textos e gostos em `data/friends.ts`, ritmo em `config/friendship.ts`. Save na versão 10.
- `gameplay/apiary.ts`: mel, que junta como a renda e vai para a despensa. O Estaleiro age em `expeditionPlan` e o Observatório em `observatoryBoost`.
- `gameplay/news.ts`: o que ficou pronto na ausência, contado pela Dona Cida na volta.
- `gameplay/perform.ts`: a porta única das mudanças. Cada ação é uma regra com nome e argumentos conferidos; `app/actions` a aplica no store e a entrega para a sincronização. Nada mais deve mudar o save durante o jogo, ou o servidor não fica sabendo.
- `gameplay/line.ts`: lançar a linha já define o peixe, pela semente do save (`seed`, `casts`, `line`). O minigame decide só se ele sai da água e com que qualidade. Save na versão 12.
- `gameplay/calendar.ts` e `festivals.ts`: que festa é agora e a participação do jogador. A edição incompleta continua no ano seguinte. Catálogo em `data/festivals.ts`, ritmo em `config/festivals.ts`.
- `gameplay/seas.ts`: cartas náuticas, mar escolhido e peixe da temporada, que muda toda segunda-feira. `entities/SeaSpots` monta o cenário de um mar por vez, longe da ilha; a viagem aparece em `ui/Voyage`, um barco navegando na carta. `ui/Curtain` ficou só para as visitas.
- Enfeites com `gift` (`data/decorations.ts`) não se compram: `copiesOf` diz quantos o jogador já ganhou.
- `gameplay/visits.ts`: o que um amigo vê da vila e os agrados. Durante a visita, `app/Game` desenha o save do amigo no lugar do jogador.
- `app/FishingController` liga o minigame ao loop, à cena e à interface. `app/FishingScene` cuida do caminho: carta, chegada do barco e mergulho da câmera até os olhos de quem pesca.
- `render/EyeCamera`: câmera em primeira pessoa. Parte do mesmo enquadramento da isométrica, para a passagem não ter corte, e assume o desenho só enquanto a vara está na mão.
- `entities/fishing/`: boneco visto de fora, vara, mãos, linha, alvo do lance, respingos e peixes. `data/fishPatterns.ts` tem os moldes de peixe, de três a cinco por mar, e o jeito de cada um chegar à isca. Espécie nova precisa entrar em um molde; há teste para isso.
- Balanceamento em `config/fishing.ts`.
- O save tem migração das versões anteriores em `services/migrate.ts`.

## Coordenadas

A vila usa um plano `(u, v)`: `u` para a direita da tela, `v` em direção à câmera. O grupo raiz é rotacionado pelo azimute da câmera, então o layout se lê como a tela. `y` é a altura; o mar está em `y = 0`.

## Renderização

- Câmera ortográfica; alvo limitado por `CAMERA.bounds`; movimento amortecido.
- `ShapeBuilder` funde as peças de um modelo em uma malha com cores por vértice. As caixas têm cantos chanfrados com normais de face, que parecem curvos com 44 triângulos (`render/geometry.ts`). Peças no mesmo plano não devem se sobrepor além dos chanfros.
- Grama, flores, árvores e os braços e pernas dos moradores usam `InstancedMesh`.
- A mata de cada área é uma malha só (`entities/Wilds`), sem as faces que a câmera nunca vê. A limpeza encolhe as plantas aos poucos, a partir da trilha, reescrevendo só os vértices delas. O cenário fixo e onde enfeite não cabe ficam em `config/scenery.ts`.
- A sombra é redesenhada em intervalos, não a cada quadro, e acompanha a câmera: usa a menor das regiões de `RENDER.shadowReach` que cobre a tela, e anda de pixel em pixel do mapa para a borda não tremer.
- Qualidade: três níveis em `config/render.ts` (resolução, sombra, grama). `services/deviceQuality.ts` dá o palpite inicial e `render/quality.ts` desce um nível se a lentidão persistir. Nunca sobe durante a visita; o nível medido é lembrado por alguns dias, fora do save.
- Terreno: `world/terrain.ts` é a única fonte de altura, usada pela malha, pela água, pelo posicionamento e pelos testes.
- Ruas: `render/environment/roadMap.ts` guarda em uma textura a distância até a beira e até o meio de cada rua, e `roadShader.ts` desenha o piso a partir dela, dentro do material do chão. Por isso a beira fica nítida em qualquer zoom e trocar o piso é só mudar um número. Postes e floreiras (`entities/StreetFurniture`) dão lugar aos enfeites do jogador.
- Água: shader próprio, com malha fina só perto da ilha. O terreno é assado em textura para cor por profundidade e espuma. As ondas vêm de `config/waves.ts`, que gera o GLSL e também move barco e boias.
- Uma entidade implementa `{ object, update?(dt, time) }`.

Medido na vila inicial em qualidade alta (1440×900, Intel Iris Xe, Edge headless): cerca de 107 draw calls e 400 mil triângulos no quadro que redesenha a sombra, 60 fps. Com a ilha inteira na tela e as três áreas abertas, em qualidade média, 144 draw calls e 384 mil triângulos. Nos mares distantes, a ilha inteira some e a cena fica em 18 a 22 draw calls e até 65 mil triângulos. O maior custo é preencher pixels, não geometria.

## Como adicionar

- **Construção:** definição em `data/buildings.ts` e modelo em `entities/buildingModels.ts`; o save guarda o terreno em `SaveData.buildings`.
- **Sistema de jogo:** regras puras em `gameplay/`, estado em `shared/save.ts` (incremente `SAVE_VERSION` e escreva a migração), ação em `gameplay/perform.ts`, painel em `ui/panels/`.
- **Objeto clicável:** volume com o id em `userData`, resolvido em `app/Game` sem a UI tocar em objetos 3D.

## Servidor

Descrito em [SERVIDOR.md](SERVIDOR.md). `server/api.ts` tem as rotas, sem saber de HTTP; `server/http.ts` faz a ponte com o Node; `server/db.ts` fala com o PostgreSQL. O servidor importa `shared/`, `gameplay/`, `data/` e `config/`, e por isso essas pastas não podem usar DOM nem Three.js.

## Limitações conhecidas

- Sem tratamento de perda de contexto WebGL.
- Níveis de qualidade ainda não validados em celulares reais.
- `localStorage` pode ser editado pelo jogador (aceitável só no protótipo).
- Save irrecuperável ou de versão desconhecida volta ao estado inicial.
