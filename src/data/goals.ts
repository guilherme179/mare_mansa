import type { Stats } from '../../shared/save';
import type { BuildingId } from './buildings';

export type Objective =
  | { kind: 'stat'; stat: keyof Stats; need: number }
  | { kind: 'species'; need: number }
  | { kind: 'building'; building: BuildingId }
  | { kind: 'renovations'; need: number }
  | { kind: 'areas'; need: number }
  /** Piso das estradas. */
  | { kind: 'roads'; need: number }
  /** Mares abertos além da costa rasa. */
  | { kind: 'seas'; need: number }
  /** Corações somados de todos os moradores. */
  | { kind: 'hearts'; need: number }
  | { kind: 'upgrades'; need: number }
  | { kind: 'decorations'; need: number }
  /** Tipos diferentes de enfeite. */
  | { kind: 'decorationKinds'; need: number };

export interface Goal {
  id: string;
  text: string;
  objective: Objective;
  coins: number;
  xp: number;
}

/** Em ordem: as três primeiras ainda não resgatadas ficam ativas. */
export const GOALS: readonly Goal[] = [
  { id: 'catch-3', text: 'Pesque 3 peixes', objective: { kind: 'stat', stat: 'caught', need: 3 }, coins: 30, xp: 20 },
  { id: 'sell-3', text: 'Venda 3 itens', objective: { kind: 'stat', stat: 'sold', need: 3 }, coins: 30, xp: 20 },
  { id: 'market', text: 'Construa o Mercado', objective: { kind: 'building', building: 'market' }, coins: 50, xp: 30 },
  { id: 'trip-1', text: 'Complete uma expedição', objective: { kind: 'stat', stat: 'expeditions', need: 1 }, coins: 40, xp: 25 },
  { id: 'deco-1', text: 'Coloque um enfeite na vila', objective: { kind: 'decorations', need: 1 }, coins: 40, xp: 25 },
  { id: 'order-1', text: 'Entregue uma encomenda', objective: { kind: 'stat', stat: 'orders', need: 1 }, coins: 60, xp: 40 },
  { id: 'harvest-4', text: 'Colha 4 itens da horta', objective: { kind: 'stat', stat: 'harvested', need: 4 }, coins: 50, xp: 30 },
  { id: 'kitchen', text: 'Construa a Cozinha', objective: { kind: 'building', building: 'kitchen' }, coins: 80, xp: 40 },
  { id: 'heart-1', text: 'Ganhe o coração de um morador', objective: { kind: 'hearts', need: 1 }, coins: 60, xp: 40 },
  { id: 'cook-1', text: 'Prepare um prato', objective: { kind: 'stat', stat: 'cooked', need: 1 }, coins: 60, xp: 40 },
  { id: 'cottage', text: 'Construa a Casa de Pescador', objective: { kind: 'building', building: 'cottage' }, coins: 80, xp: 40 },
  { id: 'species-4', text: 'Descubra 4 espécies', objective: { kind: 'species', need: 4 }, coins: 60, xp: 40 },
  { id: 'upgrade-1', text: 'Compre uma melhoria', objective: { kind: 'upgrades', need: 1 }, coins: 60, xp: 40 },
  { id: 'warehouse', text: 'Construa o Armazém', objective: { kind: 'building', building: 'warehouse' }, coins: 80, xp: 50 },
  { id: 'oysters', text: 'Construa o Viveiro de Ostras', objective: { kind: 'building', building: 'oysters' }, coins: 150, xp: 80 },
  { id: 'catch-30', text: 'Pesque 30 peixes', objective: { kind: 'stat', stat: 'caught', need: 30 }, coins: 100, xp: 80 },
  { id: 'harvest-60', text: 'Colha 60 itens da horta', objective: { kind: 'stat', stat: 'harvested', need: 60 }, coins: 150, xp: 80 },
  { id: 'order-5', text: 'Entregue 5 encomendas', objective: { kind: 'stat', stat: 'orders', need: 5 }, coins: 150, xp: 100 },
  { id: 'renovate-1', text: 'Reforme uma construção', objective: { kind: 'renovations', need: 1 }, coins: 200, xp: 80 },
  { id: 'deco-4', text: 'Tenha 4 enfeites', objective: { kind: 'decorations', need: 4 }, coins: 150, xp: 100 },
  { id: 'fishmonger', text: 'Construa a Peixaria', objective: { kind: 'building', building: 'fishmonger' }, coins: 200, xp: 120 },
  { id: 'cook-10', text: 'Prepare 10 pratos', objective: { kind: 'stat', stat: 'cooked', need: 10 }, coins: 200, xp: 120 },
  { id: 'inn', text: 'Construa a Pousada', objective: { kind: 'building', building: 'inn' }, coins: 300, xp: 180 },
  { id: 'heart-7', text: 'Some 7 corações de amizade', objective: { kind: 'hearts', need: 7 }, coins: 250, xp: 150 },
  { id: 'roads-2', text: 'Troque o piso das estradas por cascalho', objective: { kind: 'roads', need: 2 }, coins: 400, xp: 120 },
  { id: 'produce-10', text: 'Produza 10 itens', objective: { kind: 'stat', stat: 'produced', need: 10 }, coins: 200, xp: 140 },
  { id: 'species-8', text: 'Descubra 8 espécies', objective: { kind: 'species', need: 8 }, coins: 400, xp: 250 },
  { id: 'sea-1', text: 'Compre a carta de um novo mar', objective: { kind: 'seas', need: 1 }, coins: 500, xp: 200 },
  { id: 'upgrade-6', text: 'Compre 6 melhorias', objective: { kind: 'upgrades', need: 6 }, coins: 300, xp: 200 },
  { id: 'deco-20', text: 'Tenha 20 enfeites', objective: { kind: 'decorations', need: 20 }, coins: 500, xp: 150 },
  { id: 'smokehouse', text: 'Construa o Defumador', objective: { kind: 'building', building: 'smokehouse' }, coins: 400, xp: 250 },
  { id: 'renovate-6', text: 'Conclua 6 reformas', objective: { kind: 'renovations', need: 6 }, coins: 800, xp: 250 },
  { id: 'catch-200', text: 'Pesque 200 peixes', objective: { kind: 'stat', stat: 'caught', need: 200 }, coins: 600, xp: 400 },
  { id: 'harvest-500', text: 'Colha 500 itens da horta', objective: { kind: 'stat', stat: 'harvested', need: 500 }, coins: 800, xp: 400 },
  { id: 'cook-60', text: 'Prepare 60 pratos', objective: { kind: 'stat', stat: 'cooked', need: 60 }, coins: 1200, xp: 500 },
  { id: 'deco-12', text: 'Tenha 12 tipos de enfeite', objective: { kind: 'decorationKinds', need: 12 }, coins: 1200, xp: 300 },
  { id: 'species-15', text: 'Descubra 15 espécies', objective: { kind: 'species', need: 15 }, coins: 2000, xp: 500 },
  { id: 'heart-20', text: 'Some 20 corações de amizade', objective: { kind: 'hearts', need: 20 }, coins: 2000, xp: 500 },
  { id: 'order-100', text: 'Entregue 100 encomendas', objective: { kind: 'stat', stat: 'orders', need: 100 }, coins: 2000, xp: 600 },
  { id: 'renovate-14', text: 'Conclua 14 reformas', objective: { kind: 'renovations', need: 14 }, coins: 3000, xp: 600 },
  { id: 'renovate-24', text: 'Conclua 24 reformas', objective: { kind: 'renovations', need: 24 }, coins: 10000, xp: 1500 },
  { id: 'deco-24', text: 'Tenha 24 tipos de enfeite', objective: { kind: 'decorationKinds', need: 24 }, coins: 12000, xp: 1500 },
  { id: 'area-1', text: 'Abra uma área nova da ilha', objective: { kind: 'areas', need: 1 }, coins: 5000, xp: 600 },
  { id: 'roads-3', text: 'Calce as estradas com paralelepípedo', objective: { kind: 'roads', need: 3 }, coins: 4000, xp: 500 },
  { id: 'kiosk', text: 'Construa o Quiosque da Praia', objective: { kind: 'building', building: 'kiosk' }, coins: 4000, xp: 600 },
  { id: 'shipyard', text: 'Construa o Estaleiro', objective: { kind: 'building', building: 'shipyard' }, coins: 6000, xp: 800 },
  { id: 'apiary', text: 'Construa o Apiário', objective: { kind: 'building', building: 'apiary' }, coins: 8000, xp: 1000 },
  { id: 'sea-4', text: 'Navegue por todos os mares', objective: { kind: 'seas', need: 4 }, coins: 15000, xp: 1500 },
  { id: 'cook-300', text: 'Prepare 300 pratos', objective: { kind: 'stat', stat: 'cooked', need: 300 }, coins: 10000, xp: 1500 },
  { id: 'heart-35', text: 'Seja o melhor amigo da vila inteira', objective: { kind: 'hearts', need: 35 }, coins: 15000, xp: 2000 },
  { id: 'area-3', text: 'Abra a ilha inteira', objective: { kind: 'areas', need: 3 }, coins: 20000, xp: 2500 },
  { id: 'roads-4', text: 'Faça o calçadão da ilha', objective: { kind: 'roads', need: 4 }, coins: 18000, xp: 2000 },
  { id: 'observatory', text: 'Construa o Observatório', objective: { kind: 'building', building: 'observatory' }, coins: 20000, xp: 2500 },
  { id: 'species-30', text: 'Complete o álbum de peixes', objective: { kind: 'species', need: 30 }, coins: 30000, xp: 4000 },
  { id: 'renovate-36', text: 'Deixe a vila inteira no nível máximo', objective: { kind: 'renovations', need: 36 }, coins: 60000, xp: 6000 },
];
