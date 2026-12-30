# Maré Mansa

Jogo cozy de navegador sobre construir uma vila de pescadores, em 3D estilizado e câmera isométrica.
Estado atual: **Fase 5, contas e visitas** do [roadmap](docs/ROADMAP.md): pesca em cinco mares com 30 espécies, expedição, horta e cozinha, doze construções com reformas, encomendas, melhorias de equipamento, enfeites livres, estradas que melhoram, três áreas novas para abrir na ilha, amizade com os moradores, nove festas ao longo do ano, metas e 20 níveis. O progresso fica salvo no navegador ou, com uma conta opcional, no servidor, onde os amigos podem visitar a sua vila.

Para experimentar a produção sem horas de pesca, abra `http://localhost:5173/?teste` (só no `npm run dev`): uma vila rica, com save separado do seu.

Para ver o tutorial, abra `http://localhost:5173/?novo` (só no `npm run dev`): um jogo que recomeça do zero a cada recarga, também separado do seu.

Para ganhar moedas no seu próprio save, abra `http://localhost:5173/?moedas=5000` (também só no `npm run dev`). Do mesmo jeito, `?nivel=max` ou `?nivel=12` sobe o nível, guardando antes uma cópia do save que `?nivel=voltar` traz de volta, e `?pronto` termina na hora tudo o que está em andamento.

O jogo escolhe sozinho a qualidade da imagem conforme o aparelho. Para fixar um nível, abra `http://localhost:5173/?qualidade=baixa`, `media` ou `alta` (só no `npm run dev`).

## Requisitos

- Node.js 22.12 ou mais novo (desenvolvido com 24.19)
- Navegador com WebGL 2

## Instalação e execução

```bash
npm install
npm run dev        # http://localhost:5173
```

| Comando | O que faz |
| --- | --- |
| `npm run typecheck` | Verificação de tipos |
| `npm test` | Testes unitários (Vitest) |
| `npm run build` | Tipos + jogo em `dist/` + servidor em `dist-server/` |
| `npm start` | Sobe a versão de produção com a API ([como configurar](docs/SERVIDOR.md)) |
| `npm run preview` | Serve só o jogo montado, sem a API |
| `npm run simulate` | Joga sozinho com as regras reais e mostra em quantos dias o conteúdo acaba |
| `npm run smoke` | Teste em navegador real; capturas em `test-artifacts/`. `SMOKE_PART=1`, `2` ou `3` roda uma parte |

O `smoke` usa o Edge instalado (`playwright-core`, sem baixar navegadores). Para Chrome: defina `SMOKE_BROWSER=chrome`.

## Controles

| Ação | Mouse / toque | Teclado |
| --- | --- | --- |
| Mover | arrastar | WASD ou setas |
| Zoom | roda, botões + e −, pinça | |
| Centralizar | botão de mira | R ou Home |
| Fechar painel | botão × | Esc |
| Abrir uma construção | clicar nela | pelo painel Construções |
| Fisgar e subir a barra | segurar o clique em qualquer lugar | segurar Espaço |

Para recomeçar do zero sem conta, apague a chave `mare-mansa:save` do armazenamento local do navegador.

## Documentação

- [Game Design (referência de produto)](docs/GDD.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Direção de arte](docs/ART_DIRECTION.md)
- [Servidor, contas e visitas](docs/SERVIDOR.md)
- [Decisões técnicas](docs/DECISIONS.md)
- [Roadmap](docs/ROADMAP.md)

## Estrutura

```
server/            API, banco e entrega do jogo em produção
shared/            contratos do save e da API
src/
  app/             composição e inicialização
  config/          câmera, layout da vila, paleta, ondas, iluminação
  core/            store observável, aleatório determinístico
  data/            catálogos: peixes, construções, níveis
  entities/        cabana, cais, barcos, farol, objetos, gaivotas
  gameplay/        regras puras: progressão, economia, contratos de pesca
  render/          renderer, câmera, geometria, terreno, água, vegetação
  scenes/          montagem da vila
  services/        persistência e sincronização
  ui/              HUD em HTML/CSS
  world/           funções puras de terreno e ondas
tests/             testes unitários
scripts/smoke.mjs  teste de fumaça no navegador
```
