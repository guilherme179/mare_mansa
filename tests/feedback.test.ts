import { describe, expect, it } from 'vitest';
import { INITIAL_SAVE } from '../src/config/game';
import { receiveCatch } from '../src/gameplay/catch';
import { catchCard } from '../src/ui/catchCard';
import { coinsInFlight } from '../src/ui/CoinCounter';

const tainha = (weightKg: number) => ({ speciesId: 'tainha', quality: 'boa', weightKg }) as const;

describe('retorno visual', () => {
  it('só é recorde quando supera um peixe anterior da mesma espécie', () => {
    const first = receiveCatch(INITIAL_SAVE, tainha(1));
    expect([first.isNew, first.isRecord]).toEqual([true, false]);
    expect(receiveCatch(first.save, tainha(1)).isRecord).toBe(false);
    expect(receiveCatch(first.save, tainha(1.5)).isRecord).toBe(true);
  });

  it('o cartão mostra espécie, peso, estrelas e destaque', () => {
    const html = catchCard({ caught: tainha(1.5), xp: 8, isNew: false, isRecord: true });
    expect(html).toContain('Tainha');
    expect(html).toContain('1,5 kg');
    expect(html).toContain('Seu maior até hoje!');
    expect(html.match(/class="on"/g)).toHaveLength(2);
  });

  it('o número de moedas no ar cresce com o ganho, com limite', () => {
    expect(coinsInFlight(1)).toBe(3);
    expect(coinsInFlight(30)).toBeGreaterThan(3);
    expect(coinsInFlight(100000)).toBe(14);
  });
});
