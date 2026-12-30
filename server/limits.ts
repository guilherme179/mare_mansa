/** Freio contra tentativas em série, na memória deste processo. */
export class Limiter {
  private readonly hits = new Map<string, { count: number; until: number }>();

  constructor(private readonly max: number, private readonly windowMs: number) {}

  /** Conta uma tentativa; false quando passou do limite. */
  allow(key: string, now: number): boolean {
    if (this.hits.size > 10_000) for (const [k, h] of this.hits) if (h.until <= now) this.hits.delete(k);
    const hit = this.hits.get(key);
    if (!hit || hit.until <= now) {
      this.hits.set(key, { count: 1, until: now + this.windowMs });
      return true;
    }
    return ++hit.count <= this.max;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}
