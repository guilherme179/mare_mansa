import { BUILDINGS } from '../data/buildings';
import { DECORATIONS } from '../data/decorations';
import { FISH } from '../data/fish';
import { UPGRADES } from '../data/upgrades';

/** O que passa a estar disponível ao chegar em um nível. */
export function unlocksAt(level: number): string[] {
  return [
    ...FISH.filter((f) => f.minLevel === level).map((f) => `Novo peixe: ${f.name}`),
    ...BUILDINGS.filter((b) => b.minLevel === level).map((b) => `Construção: ${b.name}`),
    ...UPGRADES.flatMap((u) =>
      u.tiers.flatMap((t, i) => (t.minLevel === level ? [`Melhoria: ${u.name} ${'I'.repeat(i + 1)}`] : [])),
    ),
    ...DECORATIONS.filter((d) => d.minLevel === level).map((d) => `Enfeite: ${d.name}`),
  ];
}
