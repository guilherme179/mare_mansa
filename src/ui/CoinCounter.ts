import { ICONS } from './icons';

const COIN =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f5bd45" stroke="#a8700f" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="#ffd97a"/></svg>';

const FLIGHT = { minCoins: 3, maxCoins: 14, duration: 650, stagger: 45, count: 600 } as const;

/** Mais dinheiro, mais moedas no ar, sem encher a tela. */
export function coinsInFlight(gain: number): number {
  return Math.min(FLIGHT.maxCoins, Math.max(FLIGHT.minCoins, Math.round(2 * Math.sqrt(gain / 2))));
}

export interface CoinCounter {
  /** De onde saem as próximas moedas: o botão que acabou de ser tocado. */
  from(rect: DOMRect): void;
  set(amount: number): void;
}

/** Contador do topo: ao ganhar, as moedas voam até ele e o número sobe. O saldo real está sempre no save. */
export function mountCoinCounter(root: HTMLElement): CoinCounter {
  const box = root.querySelector<HTMLElement>('.coins')!;
  box.innerHTML = `${ICONS.coin}<span data-coins></span>`;
  const label = box.querySelector<HTMLElement>('[data-coins]')!;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let origin: { x: number; y: number } | null = null;
  let target: number | null = null;
  let shown = 0;
  let frame = 0;

  const show = (amount: number): void => {
    shown = amount;
    label.textContent = amount.toLocaleString('pt-BR');
  };

  const countTo = (amount: number, delay: number): void => {
    cancelAnimationFrame(frame);
    const from = shown;
    const start = performance.now() + delay;
    const tick = (now: number): void => {
      const t = Math.min(1, Math.max(0, (now - start) / FLIGHT.count));
      show(Math.round(from + (amount - from) * (1 - (1 - t) ** 2)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  const fly = (gain: number): void => {
    const end = box.querySelector('svg')!.getBoundingClientRect();
    const start = origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const dx = end.left + end.width / 2 - start.x;
    const dy = end.top + end.height / 2 - start.y;
    for (let i = 0; i < coinsInFlight(gain); i++) {
      const coin = document.createElement('i');
      coin.className = 'flying-coin';
      coin.innerHTML = COIN;
      coin.style.left = `${start.x}px`;
      coin.style.top = `${start.y}px`;
      root.append(coin);
      // Salta para um lado qualquer antes de ser puxada para o contador.
      const jumpX = (Math.random() - 0.5) * 110;
      const jumpY = -20 - Math.random() * 60;
      const flight = coin.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
          { transform: `translate(calc(-50% + ${jumpX}px), calc(-50% + ${jumpY}px)) scale(1.1)`, opacity: 1, offset: 0.3, easing: 'ease-in' },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.8)`, opacity: 1 },
        ],
        { duration: FLIGHT.duration, delay: i * FLIGHT.stagger, easing: 'ease-out', fill: 'both' },
      );
      flight.onfinish = () => {
        coin.remove();
        box.animate([{ scale: 1 }, { scale: 1.09 }, { scale: 1 }], { duration: 140 });
      };
    }
  };

  return {
    from(rect) {
      origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    },
    set(amount) {
      if (amount === target) return;
      const first = target === null;
      const gain = amount - (target ?? 0);
      target = amount;
      if (first || calm.matches) {
        cancelAnimationFrame(frame);
        return show(amount);
      }
      if (gain > 0) fly(gain);
      countTo(amount, gain > 0 ? FLIGHT.duration : 0);
    },
  };
}
