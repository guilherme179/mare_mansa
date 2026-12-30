import { REEL_NAMES, ROD_NAMES } from '../data/baits';
import type { UpgradeId } from '../data/upgrades';
import type { Unlock } from '../gameplay/unlocks';
import { buildingIcon } from './buildingIcon';
import { fishIcon } from './fishIcon';
import { areaIcon } from './thumbs/areas';
import { boatPartIcon } from './thumbs/boat';
import { cropIcon, LOCKED_PLOT } from './thumbs/crops';
import { decorationIcon } from './thumbs/decorations';
import { dishIcon, STOVE_ICON } from './thumbs/dishes';
import { reelIcon, rodIcon } from './thumbs/gear';
import { roadsIcon } from './thumbs/roads';
import { seaIcon } from './thumbs/seas';

const LABELS: Record<Unlock['kind'], string> = { area: 'Área nova', fish: 'Peixe', building: 'Construção', upgrade: 'Melhoria', decoration: 'Enfeite', crop: 'Planta', sea: 'Novo mar', dish: 'Receita', renovation: 'Reforma', plot: 'Horta', roads: 'Estradas', stove: 'Cozinha' };

function upgradeArt(id: UpgradeId, tier: number): string {
  if (id === 'rod') return rodIcon(ROD_NAMES[tier] ?? ROD_NAMES[0]);
  if (id === 'reel') return reelIcon(REEL_NAMES[tier] ?? REEL_NAMES[0]);
  return boatPartIcon(id);
}

function art(unlock: Unlock): string {
  if (unlock.kind === 'area') return areaIcon(unlock.id);
  if (unlock.kind === 'fish') return fishIcon(unlock.id);
  if (unlock.kind === 'building' || unlock.kind === 'renovation') return buildingIcon(unlock.id);
  if (unlock.kind === 'crop') return cropIcon(unlock.id);
  if (unlock.kind === 'dish') return dishIcon(unlock.id);
  if (unlock.kind === 'sea') return seaIcon(unlock.id);
  if (unlock.kind === 'roads') return roadsIcon(unlock.tier);
  if (unlock.kind === 'plot') return LOCKED_PLOT;
  if (unlock.kind === 'stove') return STOVE_ICON;
  if (unlock.kind === 'decoration') return decorationIcon(unlock.id);
  return upgradeArt(unlock.id, unlock.tier);
}

/** Uma novidade na tela de novo nível. */
export const unlockCard = (unlock: Unlock): string =>
  `<li><figure>${art(unlock)}</figure><small>${LABELS[unlock.kind]}</small>${unlock.name}</li>`;
