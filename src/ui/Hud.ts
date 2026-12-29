import type { SaveData } from '../../shared/save';
import { GAME_NAME } from '../config/game';
import type { GameActions } from '../app/actions';
import type { Store } from '../core/Store';
import { remainingMs } from '../gameplay/expedition';
import { levelFromXp } from '../gameplay/progression';
import { mountFishingView, type FishingPort } from './FishingView';
import { formatDuration } from './format';
import { ICONS } from './icons';
import { PANELS, type PanelDefinition } from './panels';

export interface CameraActions {
  zoomIn(): void;
  zoomOut(): void;
  resetCamera(): void;
}

const el = <T extends HTMLElement>(root: ParentNode, selector: string): T => root.querySelector<T>(selector)!;

/** Interface HTML sobre o canvas. Não conhece Three.js. */
export function mountHud(
  root: HTMLElement,
  store: Store<SaveData>,
  fishing: FishingPort,
  game: GameActions,
  view: CameraActions,
): void {
  root.innerHTML = `
    <header class="top">
      <div class="brand panel-box">
        <h1>${GAME_NAME}</h1>
        <div class="level">
          <span class="badge" data-level></span>
          <div class="xp">
            <div class="bar" role="progressbar" aria-label="Experiência" aria-valuemin="0"><i data-xp-fill></i></div>
            <small data-xp-text></small>
          </div>
        </div>
      </div>
      <div class="coins panel-box" title="Moedas">${ICONS.coin}<span data-coins></span></div>
    </header>

    <div class="camera-controls">
      <button type="button" data-camera="zoomIn" aria-label="Aproximar">${ICONS.plus}</button>
      <button type="button" data-camera="zoomOut" aria-label="Afastar">${ICONS.minus}</button>
      <button type="button" data-camera="resetCamera" aria-label="Centralizar a vila" title="Centralizar (R)">${ICONS.home}</button>
    </div>

    <section class="drawer panel-box" id="drawer" hidden>
      <header><h2></h2><button type="button" data-close aria-label="Fechar">${ICONS.close}</button></header>
      <p></p>
      <ul></ul>
    </section>

    <div class="toast panel-box" role="status" hidden></div>

    <nav class="toolbar panel-box" aria-label="Ações da vila">
      ${PANELS.map((p) => `<button type="button" data-panel="${p.id}" aria-expanded="false" aria-controls="drawer">${ICONS[p.icon]}<span>${p.label}</span></button>`).join('')}
    </nav>`;

  const drawer = el<HTMLElement>(root, '#drawer');
  let open: PanelDefinition | null = null;

  const context = () => {
    const save = store.get();
    return { save, level: levelFromXp(save.player.totalXp).level, now: Date.now() };
  };

  const renderDrawer = (): void => {
    drawer.hidden = !open;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-panel]')) {
      button.setAttribute('aria-expanded', String(button.dataset.panel === open?.id));
    }
    if (!open) return;
    const data = context();
    el(drawer, 'h2').textContent = open.label;
    el(drawer, 'p').textContent = open.notice(data);
    el(drawer, 'ul').innerHTML = open.render(data);
  };

  let toastTimer = 0;
  const toast = (message: string): void => {
    const box = el<HTMLElement>(root, '.toast');
    box.textContent = message;
    box.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (box.hidden = true), 3200);
  };

  const runAction = (name: string, arg: string, quantity: number): void => {
    if (name === 'sell') {
      const { coins, xp } = game.sell(arg, quantity);
      if (coins) toast(`Vendido por ${coins} moedas. +${xp} XP`);
    } else if (name === 'expedition') {
      game.startExpedition(arg);
    } else if (name === 'collect') {
      const { catches, xp } = game.collectExpedition();
      if (catches.length) toast(`A expedição trouxe ${catches.length} peixes. +${xp} XP`);
    } else if (name === 'cast') {
      open = null;
      renderDrawer();
      fishing.cast();
    }
  };

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    const { panel, camera, action, arg, quantity } = button.dataset;
    if (camera) view[camera as keyof CameraActions]();
    if (action) runAction(action, arg ?? '', Number(quantity));
    if (panel) {
      fishing.stop();
      open = open?.id === panel ? null : (PANELS.find((p) => p.id === panel) ?? null);
    }
    if ('close' in button.dataset) open = null;
    if (panel || 'close' in button.dataset) renderDrawer();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    fishing.stop();
    open = null;
    renderDrawer();
  });

  // Atualiza só o cronômetro, sem recriar os botões sob o ponteiro.
  let knownLeft = 0;
  window.setInterval(() => {
    const left = remainingMs(store.get(), Date.now());
    const countdown = root.querySelector('[data-countdown]');
    if (countdown) countdown.textContent = formatDuration(left);
    if (knownLeft > 0 && left === 0 && store.get().expedition) {
      toast('O barco voltou! Recolha em Pescar.');
      renderDrawer();
    }
    knownLeft = left;
  }, 250);

  mountFishingView(root, fishing);

  let knownLevel = context().level;
  store.subscribe((save) => {
    const info = levelFromXp(save.player.totalXp);
    if (info.level > knownLevel) toast(`Você chegou ao nível ${info.level}!`);
    knownLevel = info.level;
    el(root, '[data-coins]').textContent = save.player.coins.toLocaleString('pt-BR');
    el(root, '[data-level]').textContent = String(info.level);
    el(root, '[data-level]').setAttribute('aria-label', `Nível ${info.level}`);
    el(root, '[data-xp-fill]').style.width = `${info.ratio * 100}%`;
    el(root, '[data-xp-text]').textContent = info.xpForNext ? `${info.xpIntoLevel} / ${info.xpForNext} XP` : 'Nível máximo';
    const bar = el(root, '.bar');
    bar.setAttribute('aria-valuemax', String(info.xpForNext));
    bar.setAttribute('aria-valuenow', String(info.xpIntoLevel));
    renderDrawer();
  });
}
