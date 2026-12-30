import type { Objective } from '../data/goals';
import { buildingIcon, SITE_ICON } from './buildingIcon';
import { fishIcon } from './fishIcon';
import { portrait } from './portrait';
import { areaIcon } from './thumbs/areas';
import { roadsIcon } from './thumbs/roads';
import { expeditionIcon } from './thumbs/boat';
import { cropIcon } from './thumbs/crops';
import { decorationIcon } from './thumbs/decorations';
import { dishIcon } from './thumbs/dishes';
import { rodIcon } from './thumbs/gear';
import { SCENES } from './thumbs/scenes';
import { seaIcon } from './thumbs/seas';

const STATS = {
  caught: SCENES.cast,
  sold: SCENES.safe,
  expeditions: expeditionIcon('curta'),
  orders: portrait('cida'),
  produced: SCENES.stock,
  harvested: cropIcon('tomate'),
  cooked: dishIcon('moqueca'),
};

/** Desenho que resume o objetivo de uma meta. */
export function goalIcon(objective: Objective): string {
  if (objective.kind === 'building') return buildingIcon(objective.building);
  if (objective.kind === 'species') return fishIcon('robalo');
  if (objective.kind === 'renovations') return SITE_ICON;
  if (objective.kind === 'upgrades') return rodIcon('Vara de fibra');
  if (objective.kind === 'decorations') return decorationIcon('flowerbed');
  if (objective.kind === 'decorationKinds') return decorationIcon('fountain');
  if (objective.kind === 'hearts') return portrait('rosa');
  if (objective.kind === 'roads') return roadsIcon(objective.need);
  if (objective.kind === 'areas') return areaIcon('enseada');
  if (objective.kind === 'seas') return seaIcon('recife');
  return STATS[objective.stat];
}
