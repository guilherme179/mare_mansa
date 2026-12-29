import { describe, expect, it } from 'vitest';
import { soundForChange } from '../src/app/soundEvents';
import { TEST_SAVE } from '../src/app/testSave';
import { addCoins, addXp } from '../src/gameplay/economy';

describe('sons do jogo', () => {
  it('escolhe um efeito pelo que mudou no save', () => {
    expect(soundForChange(TEST_SAVE, TEST_SAVE)).toBeNull();
    expect(soundForChange(TEST_SAVE, addCoins(TEST_SAVE, 5))).toBe('coins');
    expect(soundForChange(TEST_SAVE, addXp(addCoins(TEST_SAVE, 5), 100_000))).toBe('level');
    const built = { ...TEST_SAVE, buildings: [{ buildingId: 'market', lotId: 'centro', readyAt: 0, job: null }] };
    expect(soundForChange(TEST_SAVE, addCoins(built, -150))).toBe('build');
  });
});
