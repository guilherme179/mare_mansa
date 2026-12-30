/** Traduz o que muda no jogo em efeitos sonoros. */
import type { SaveData } from '../../shared/save';
import type { Sound } from '../audio/Sound';
import type { Store } from '../core/Store';
import type { AnglingState } from '../gameplay/fishing';
import { levelFromXp } from '../gameplay/progression';

const works = (save: SaveData): number => save.buildings.reduce((sum, b) => sum + (b.level ?? 1), 0);

export function soundForChange(before: SaveData, after: SaveData): Parameters<Sound['play']>[0] | null {
  if (levelFromXp(after.player.totalXp).level > levelFromXp(before.player.totalXp).level) return 'level';
  if (after.buildings.length > before.buildings.length || works(after) > works(before) || Object.keys(after.areas).length > Object.keys(before.areas).length || after.seas.length > before.seas.length || after.roads.level > before.roads.level) return 'build';
  if (Object.entries(after.friends).some(([id, f]) => f.giftDay !== (before.friends[id]?.giftDay ?? 0))) return 'collect';
  if (after.player.coins !== before.player.coins) return 'coins';
  // Produção, expedição ou mel recolhido.
  if ((after.pantry.mel ?? 0) > (before.pantry.mel ?? 0)) return 'collect';
  if (after.stats.produced > before.stats.produced || after.stats.expeditions > before.stats.expeditions || after.stats.harvested > before.stats.harvested || after.stats.cooked > before.stats.cooked) return 'collect';
  return null;
}

export function bindSaveSounds(store: Store<SaveData>, sound: Sound): void {
  let before = store.get();
  store.subscribe((after) => {
    const effect = soundForChange(before, after);
    before = after;
    if (effect) sound.play(effect);
  });
}

export function fishingSounds(sound: Sound): (state: AnglingState | null) => void {
  let phase: AnglingState['phase'] | undefined;
  return (state) => {
    if (state?.phase === 'reeling' && state.inside) sound.play('reel');
    if (state?.phase === phase) return;
    phase = state?.phase;
    if (phase === 'waiting') sound.play('splash');
    else if (phase === 'bite') sound.play('bite');
    else if (phase === 'caught') sound.play('catch');
    else if (phase === 'escaped') sound.play('escape');
  };
}
