import { CAST, QUALITIES } from '../config/fishing';
import { FISH } from '../data/fish';
import type { FishingOutcome } from '../app/FishingController';
import { catchCard } from './catchCard';
import { canCharge, isAim, type AnglingState, type EscapeReason, type Phase } from '../gameplay/fishing';

export interface FishingPort {
  cast(): void;
  stop(): void;
  setHolding(holding: boolean): void;
  onChange(listener: (state: AnglingState | null, outcome: FishingOutcome | null) => void): void;
}

const ESCAPES: Record<EscapeReason, string> = {
  early: 'Você puxou cedo demais e espantou o peixe.',
  late: 'Demorou para fisgar e o peixe foi embora.',
  lost: 'O peixe escapou da barra. Quase!',
};

/** O botão grande diz o que o toque faz agora. */
const REEL: Partial<Record<Phase, string>> = { waiting: 'Fisgar', bite: 'Fisgar!', reeling: 'Segure para subir' };

const FISH_ICON = '<svg viewBox="0 0 32 20" aria-hidden="true"><path d="M2 10C8 1 19 1 24 10C19 19 8 19 2 10Z" fill="#ff9f43" stroke="#4a3326" stroke-width="2"/><path d="M23 10L30 3V17Z" fill="#ff9f43" stroke="#4a3326" stroke-width="2" stroke-linejoin="round"/><circle cx="8" cy="8" r="1.8" fill="#4a3326"/></svg>';

/** O minigame por cima da vista em primeira pessoa. Segurar o clique (em qualquer lugar) ou Espaço lança, fisga e sobe a barra. */
export function mountFishingView(root: HTMLElement, fishing: FishingPort, mayCast: () => boolean = () => true): void {
  const panel = document.createElement('section');
  panel.className = 'fishing';
  panel.hidden = true;
  panel.innerHTML = `
    <p class="status" role="status"></p>
    <div class="power" aria-hidden="true"><b style="width:${(1 - CAST.sweet) * 100}%"></b><i data-power></i></div>
    <div class="catch-card panel-box" aria-hidden="true" hidden></div>
    <div class="meters">
      <div class="column"><i class="catch-bar" data-bar></i><span class="fish" data-fish>${FISH_ICON}</span></div>
      <div class="catch-meter" aria-label="Captura"><i data-progress></i></div>
    </div>
    <button type="button" class="reel"></button>
    <div class="row">
      <button type="button" class="action" data-again>Pescar mais</button>
      <button type="button" class="action secondary" data-quit>Guardar a vara</button>
    </div>`;
  // Cobre a cena durante a pesca: clicar em qualquer lugar conta, e a câmera não se mexe.
  const catcher = document.createElement('div');
  catcher.className = 'catcher';
  catcher.hidden = true;
  root.prepend(catcher);
  root.append(panel);

  const q = <T extends HTMLElement>(selector: string): T => panel.querySelector<T>(selector)!;
  const reel = q<HTMLButtonElement>('.reel');
  const status = q('.status');
  let active = false;

  const hold = (value: boolean): void => {
    reel.classList.toggle('held', value);
    fishing.setHolding(value);
  };
  for (const target of [reel, catcher, q('.meters')]) {
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      hold(true);
    });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, () => hold(false));
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    if (e.code !== 'Space') return;
    // Soltar sempre vale; apertar só durante a pesca.
    if (!active) {
      if (!down) hold(false);
      return;
    }
    e.preventDefault();
    if (!e.repeat) hold(down);
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));
  // Só devolve a vara à mão. A força é outro gesto, depois que a barra aparece.
  q('[data-again]').addEventListener('click', () => {
    if (mayCast()) fishing.cast();
  });
  q('[data-quit]').addEventListener('click', () => fishing.stop());

  const setText = (element: HTMLElement, text: string): void => {
    // Evita que o leitor de tela repita a mesma frase a cada quadro.
    if (element.textContent !== text) element.textContent = text;
  };

  fishing.onChange((state, outcome) => {
    panel.hidden = !state;
    active = !!state && state.phase !== 'caught' && state.phase !== 'escaped';
    if (!state) {
      catcher.hidden = true;
      root.classList.remove('is-fishing');
      return;
    }
    panel.dataset.phase = state.phase;
    catcher.hidden = !active;
    root.classList.add('is-fishing');
    const ready = isAim(state) && canCharge(state);
    reel.hidden = !active || state.phase === 'casting' || (isAim(state) && !ready);
    const card = q('.catch-card');
    card.hidden = state.phase !== 'caught';
    q('.meters').hidden = state.phase !== 'reeling';
    // A marca de onde se soltou fica um instante na tela.
    const released = state.phase === 'casting' && state.elapsed < 0.6;
    q('.power').hidden = !ready && !released;
    q('.power').classList.toggle('released', released);
    q('.row').hidden = state.phase === 'travel';
    q('.row [data-again]').hidden = active;
    if (isAim(state)) {
      setText(reel, state.charging ? 'Solte para lançar' : 'Segure para lançar');
      setText(status, !ready ? '' : state.charging ? 'Solte na faixa dourada!' : 'Segure para dar força e solte para lançar.');
      q('[data-power]').style.left = `${state.power * 100}%`;
      q('.power').classList.toggle('sweet', state.charging && state.power >= CAST.sweet);
      return;
    }
    setText(reel, REEL[state.phase] ?? '');

    if (state.phase === 'casting') setText(status, state.power >= CAST.sweet ? 'Lance caprichado! O peixe vem mais rápido.' : 'Lá vai a linha…');
    if (state.phase === 'waiting') setText(status, 'Espere a boia afundar de verdade.');
    if (state.phase === 'bite') setText(status, 'Mordeu! Fisgue agora!');
    if (state.phase === 'reeling') {
      setText(status, 'Mantenha o peixe dentro da barra verde!');
      const bar = q('[data-bar]');
      bar.style.bottom = `${state.barPos * 100}%`;
      bar.style.height = `${state.barSize * 100}%`;
      bar.classList.toggle('inside', state.inside);
      q('[data-fish]').style.bottom = `${state.fishPos * 100}%`;
      q('[data-progress]').style.height = `${state.progress * 100}%`;
    }
    if (state.phase === 'escaped') setText(status, ESCAPES[state.reason!]);
    if (state.phase === 'caught' && outcome) {
      const { caught } = outcome;
      card.innerHTML = catchCard(outcome);
      const name = FISH.find((f) => f.id === caught.speciesId)?.name ?? caught.speciesId;
      const weight = caught.weightKg.toLocaleString('pt-BR');
      setText(
        status,
        `${outcome.isNew ? 'Nova espécie! ' : ''}${name} de ${weight} kg, qualidade ${QUALITIES[caught.quality].label.toLowerCase()}. +${outcome.xp} XP`,
      );
    }
  });
}
