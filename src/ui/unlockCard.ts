import { REEL_NAMES, ROD_NAMES } from '../data/baits';
import type { UpgradeId } from '../data/upgrades';
import type { Unlock } from '../gameplay/unlocks';
import { buildingIcon } from './buildingIcon';
import { fishIcon } from './fishIcon';
import { boatPartIcon } from './thumbs/boat';
import { decorationIcon } from './thumbs/decorations';
import { reelIcon, rodIcon } from './thumbs/gear';

const LABELS: Record<Unlock['kind'], string> = { fish: 'Peixe', building: 'Construção', upgrade: 'Melhoria', decoration: 'Enfeite' };

function upgradeArt(id: UpgradeId, tier: number): string {
  if (id === 'rod') return rodIcon(ROD_NAMES[tier] ?? ROD_NAMES[0]);
  if (id === 'reel') return reelIcon(REEL_NAMES[tier] ?? REEL_NAMES[0]);
  return boatPartIcon(id);
}

function art(unlock: Unlock): string {
  if (unlock.kind === 'fish') return fishIcon(unlock.id);
  if (unlock.kind === 'building') return buildingIcon(unlock.id);
  if (unlock.kind === 'decoration') return decorationIcon(unlock.id);
  return upgradeArt(unlock.id, unlock.tier);
}

/** Uma novidade na tela de novo nível. */
export const unlockCard = (unlock: Unlock): string =>
  `<li><figure>${art(unlock)}</figure><small>${LABELS[unlock.kind]}</small>${unlock.name}</li>`;
