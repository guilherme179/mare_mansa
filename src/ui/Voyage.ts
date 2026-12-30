import type { RegionId } from '../data/fish';
import { CHART, chartArt, routeOf, SAILBOAT } from './thumbs/chart';
import { seaIcon } from './thumbs/seas';

export interface Trip {
  from: RegionId;
  to: RegionId;
  /** Nome do destino. */
  label: string;
  /** A carta cobre a tela inteira: hora de trocar a cena por trás dela. */
  cover(): void;
  /** A carta começou a abrir. */
  arrive(): void;
}

export interface Voyage {
  sail(trip: Trip): void;
  skip(): void;
  readonly sailing: boolean;
}

const [FADE, SECONDS, STILL] = [0.3, 2.3, 0.7];

/** A viagem de um mar a outro: o barco navega pela carta náutica enquanto a cena é trocada por trás. */
export function mountVoyage(root: HTMLElement, still: () => boolean): Voyage {
  const sheet = document.createElement('div');
  sheet.className = 'voyage';
  sheet.hidden = true;
  root.append(sheet);
  let trip: Trip | null = null;
  let covered = false;
  let frame = 0;
  let started = 0;
  let closing = 0;

  const cover = (): void => {
    if (covered || !trip) return;
    covered = true;
    trip.cover();
  };
  /** Troca a cena, se ainda faltar, e abre a carta. */
  const finish = (): void => {
    const done = trip;
    if (!done) return;
    cover();
    cancelAnimationFrame(frame);
    trip = null;
    // Dois quadros para o cenário novo ser desenhado antes de aparecer.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (trip) return;
        sheet.classList.remove('open');
        closing = window.setTimeout(() => (sheet.hidden = true), FADE * 1000);
        done.arrive();
      }),
    );
  };

  sheet.addEventListener('pointerdown', () => finish());

  return {
    get sailing() {
      return trip !== null;
    },
    skip: finish,
    sail(next) {
      // Mudou de ideia no meio do caminho: a viagem anterior acaba sem ser mostrada.
      if (trip) {
        cover();
        cancelAnimationFrame(frame);
      }
      window.clearTimeout(closing);
      trip = next;
      covered = false;
      const home = next.to === 'costa-rasa';
      const far = home ? next.from : next.to;
      const quiet = still();
      sheet.innerHTML = `
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          ${chartArt()}
          ${(Object.keys(CHART) as RegionId[]).map((id) => `<g class="stop${id === next.to ? ' goal' : ''}" transform="translate(${CHART[id].x - 34} ${CHART[id].y - 34})"><svg width="68" height="68" viewBox="0 0 64 64">${seaIcon(id)}</svg></g>`).join('')}
          <path class="route" d="${routeOf(far)}"/>
          <g class="ship">${SAILBOAT}</g>
        </svg>
        <p role="status">${home ? 'De volta para' : 'A caminho de'} <b>${next.label}</b></p>
        <small>Toque para chegar logo</small>`;
      sheet.hidden = false;
      const svg = sheet.querySelector('svg')!;
      const path = sheet.querySelector<SVGPathElement>('.route')!;
      const ship = sheet.querySelector<SVGGElement>('.ship')!;
      const length = path.getTotalLength();
      // A largura visível fecha em volta do barco no meio do caminho.
      const place = (k: number): void => {
        const at = home ? 1 - k : k;
        const p = path.getPointAtLength(at * length);
        const ahead = path.getPointAtLength(Math.min(1, Math.max(0, at + (home ? -0.02 : 0.02))) * length);
        const flip = ahead.x < p.x - 0.05 ? -1 : 1;
        ship.setAttribute('transform', `translate(${p.x} ${p.y + Math.sin(k * 30) * 1.2}) rotate(${Math.sin(k * 24) * 4}) scale(${flip * 0.9} 0.9)`);
        const zoom = 400 - 150 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.5);
        const [x, y] = [p.x, p.y].map((c) => Math.min(400 - zoom / 2, Math.max(zoom / 2, c)) - zoom / 2);
        svg.setAttribute('viewBox', `${x} ${y} ${zoom} ${zoom}`);
      };
      place(quiet ? 0.999 : 0);
      void sheet.offsetWidth;
      sheet.classList.add('open');
      started = performance.now();
      const total = quiet ? STILL : home ? SECONDS * 0.75 : SECONDS;
      const step = (): void => {
        if (trip !== next) return;
        const seconds = (performance.now() - started) / 1000;
        const k = Math.min(1, Math.max(0, (seconds - FADE * 0.6) / (total - FADE * 0.6)));
        if (!quiet) place(k * k * (3 - 2 * k));
        if (seconds > FADE + 0.1) cover();
        if (seconds >= total) return finish();
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
  };
}
