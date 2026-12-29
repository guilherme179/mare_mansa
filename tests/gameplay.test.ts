import { describe, expect, it } from 'vitest';
import { INITIAL_SAVE } from '../src/config/game';
import { addCoins, addItem } from '../src/gameplay/economy';
import { levelFromXp } from '../src/gameplay/progression';
import { LocalStorageSaveRepository } from '../src/services/LocalStorageSaveRepository';

const memory = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe('progressão', () => {
  it('deriva o nível da XP total', () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(100)).toMatchObject({ level: 2, xpIntoLevel: 0, xpForNext: 150 });
    expect(levelFromXp(999999)).toMatchObject({ level: 20, xpForNext: 0, ratio: 1 });
  });
});

describe('economia', () => {
  it('recusa saldo ou estoque negativo', () => {
    expect(addCoins(INITIAL_SAVE, -10_000)).toBe(INITIAL_SAVE);
    expect(addItem(INITIAL_SAVE, 'sardinha', -1)).toBe(INITIAL_SAVE);
  });

  it('não altera o save original', () => {
    const next = addItem(addCoins(INITIAL_SAVE, 5), 'sardinha', 2);
    expect(next.player.coins).toBe(INITIAL_SAVE.player.coins + 5);
    expect(next.inventory).toEqual({ sardinha: 2 });
    expect(INITIAL_SAVE.inventory).toEqual({});
  });
});

describe('persistência local', () => {
  it('salva e recarrega', async () => {
    const storage = memory();
    const repo = new LocalStorageSaveRepository('k', () => storage);
    await repo.save(INITIAL_SAVE);
    expect(await repo.load()).toEqual(INITIAL_SAVE);
  });

  it('ignora dados corrompidos ou de outra versão', async () => {
    const storage = memory();
    const repo = new LocalStorageSaveRepository('k', () => storage);
    storage.data.set('k', '{oops');
    expect(await repo.load()).toBeNull();
    storage.data.set('k', JSON.stringify({ ...INITIAL_SAVE, version: 99 }));
    expect(await repo.load()).toBeNull();
  });
});
