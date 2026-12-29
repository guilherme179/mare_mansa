import { describe, expect, it } from 'vitest';
import { BAITS, REEL_NAMES, ROD_NAMES } from '../src/data/baits';
import { BUILDINGS } from '../src/data/buildings';
import { DECORATIONS } from '../src/data/decorations';
import { FISH } from '../src/data/fish';
import { buildingIcon } from '../src/ui/buildingIcon';
import { fishIcon } from '../src/ui/fishIcon';
import { baitIcon } from '../src/ui/thumbs/baits';
import { decorationIcon } from '../src/ui/thumbs/decorations';
import { reelIcon, rodIcon } from '../src/ui/thumbs/gear';
import { SCENES } from '../src/ui/thumbs/scenes';

const ICONS = [
  ...BUILDINGS.map((b) => buildingIcon(b.id)),
  ...DECORATIONS.map((d) => decorationIcon(d.id)),
  ...BAITS.map((b) => baitIcon(b.id)),
  ...ROD_NAMES.map(rodIcon),
  ...REEL_NAMES.map(reelIcon),
  ...Object.values(SCENES),
  ...FISH.flatMap((f) => [fishIcon(f.id), fishIcon(f.id, true)]),
];

describe('miniaturas', () => {
  it('cada espécie tem desenho próprio, sem cair no padrão', () => {
    expect(new Set(FISH.map((f) => fishIcon(f.id))).size).toBe(FISH.length);
  });

  it('não têm coordenada quebrada, texto nem id que se repita na página', () => {
    for (const svg of ICONS) {
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/NaN|undefined|<text|<title|\bid=/);
    }
  });
});
