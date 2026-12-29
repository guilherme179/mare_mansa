import { describe, expect, it } from 'vitest';
import { QUALITY, QUALITY_CHECK } from '../src/config/render';
import { softBox } from '../src/render/geometry';
import { guessQuality, isQualityLevel, QualityMonitor, recallQuality } from '../src/render/quality';

/** Roda `seconds` segundos a uma taxa fixa e devolve as mudanças de nível. */
const run = (monitor: QualityMonitor, fps: number, seconds: number): string[] => {
  const changes: string[] = [];
  for (let i = 0; i < fps * seconds; i++) {
    const level = monitor.frame(1 / fps);
    if (level) changes.push(level);
  }
  return changes;
};

describe('nível de qualidade', () => {
  it('começa alto no computador e mais leve no toque', () => {
    expect(guessQuality({ touch: false, memoryGb: 2 })).toBe('alta');
    expect(guessQuality({ touch: true })).toBe('media');
    expect(guessQuality({ touch: true, memoryGb: 8 })).toBe('media');
    expect(guessQuality({ touch: true, memoryGb: 2 })).toBe('baixa');
  });

  it('fica onde está quando a taxa é boa', () => {
    expect(run(new QualityMonitor('alta'), 60, 60)).toEqual([]);
  });

  it('desce um nível por vez na lentidão e para no mais leve', () => {
    const monitor = new QualityMonitor('alta');
    expect(run(monitor, 25, 60)).toEqual(['media', 'baixa']);
    expect(monitor.level).toBe('baixa');
  });

  it('não volta a subir quando a taxa melhora', () => {
    const monitor = new QualityMonitor('alta');
    run(monitor, 25, 9);
    expect(monitor.level).toBe('media');
    expect(run(monitor, 60, 60)).toEqual([]);
  });

  it('ignora o carregamento, um engasgo e a volta de uma aba escondida', () => {
    const monitor = new QualityMonitor('alta');
    expect(run(monitor, 10, QUALITY_CHECK.settleSeconds)).toEqual([]);
    expect(run(monitor, 60, 10)).toEqual([]);
    expect(run(monitor, 15, QUALITY_CHECK.windowSeconds)).toEqual([]);
    expect(run(monitor, 60, 10)).toEqual([]);
    expect(monitor.frame(30)).toBeNull();
    expect(run(monitor, 10, QUALITY_CHECK.settleSeconds)).toEqual([]);
  });

  it('lembra o nível medido, por alguns dias e só para baixo', () => {
    const now = 1_800_000_000_000;
    const day = 86_400_000;
    expect(recallQuality('media', `baixa ${now - day}`, now)).toBe('baixa');
    expect(recallQuality('media', `baixa ${now - (QUALITY_CHECK.rememberDays + 1) * day}`, now)).toBe('media');
    expect(recallQuality('baixa', `media ${now}`, now)).toBe('baixa');
    for (const broken of [null, '', 'baixa', 'ultra 1', 'baixa xyz']) expect(recallQuality('alta', broken, now)).toBe('alta');
  });

  it('cada nível é mais leve que o anterior', () => {
    const { alta, media, baixa } = QUALITY;
    for (const key of ['pixelRatio', 'shadowMapSize', 'grass'] as const) {
      expect(media[key]).toBeLessThan(alta[key]);
      expect(baixa[key]).toBeLessThan(media[key]);
    }
    expect(isQualityLevel('baixa')).toBe(true);
    expect(isQualityLevel('toString')).toBe(false);
  });
});

describe('caixa de cantos suaves', () => {
  it('mantém o tamanho pedido, fechada e com as faces para fora', () => {
    const box = softBox(2, 1, 0.5, 0.06);
    box.computeBoundingBox();
    expect(box.boundingBox!.max.toArray()).toEqual([1, 0.5, 0.25]);
    const index = [...box.index!.array];
    const p = box.getAttribute('position');
    expect(index.length / 3).toBe(44);
    // Volume com sinal: positivo e quase o da caixa só se todos os triângulos olharem para fora.
    let volume = 0;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [p.getX(index[i + k]!), p.getY(index[i + k]!), p.getZ(index[i + k]!)]) as [number[], number[], number[]];
      volume += (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) + a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) / 6;
    }
    expect(volume).toBeGreaterThan(0.97);
    expect(volume).toBeLessThan(1);
  });
});
