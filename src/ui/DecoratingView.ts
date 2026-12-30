import type { DecoratingState } from '../app/DecoratingController';
import { decorationById } from '../config/decorations';
import type { DecorationRefusal } from '../gameplay/decorating';
import { ICONS } from './icons';
import { coins } from './panels/common';
import { decorationIcon } from './thumbs/decorations';

export interface DecoratingPort {
  readonly state: DecoratingState | null;
  start(id: string): void;
  edit(index: number): void;
  turn(): void;
  confirm(): DecorationRefusal | null;
  giveBack(): number;
  stop(): void;
  onChange(listener: (state: DecoratingState | null) => void): void;
}

const REFUSALS: Record<DecorationRefusal, string> = {
  water: 'Aqui a maré leva. Tente mais longe da água.',
  wild: 'Aqui ainda é mata fechada.',
  path: 'Os moradores passam por aqui.',
  blocked: 'Este lugar já está ocupado.',
  decoration: 'Já tem um enfeite aqui.',
  coins: 'Faltam moedas para mais um.',
  full: 'A vila já tem todos os enfeites que cabem.',
  level: 'Ainda não dá para usar este enfeite.',
  gift: 'Este enfeite é um presente. Ainda não chegou a hora dele.',
  placed: 'Este presente já está na vila.',
  unknown: 'Este enfeite não existe mais.',
};

/** Barra de posicionar enfeites. A cena continua livre em volta dela. */
export function mountDecoratingView(root: HTMLElement, decorating: DecoratingPort, toast: (message: string) => void): void {
  const panel = document.createElement('section');
  panel.className = 'decorating panel-box';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Posicionar enfeite');
  panel.innerHTML = `
    <figure></figure>
    <div><strong></strong><p role="status"></p></div>
    <button type="button" class="quit" data-quit aria-label="Fechar">${ICONS.close}</button>
    <div class="row">
      <button type="button" class="action secondary" data-turn>${ICONS.rotate}Girar</button>
      <button type="button" class="action secondary" data-back></button>
      <button type="button" class="action" data-confirm></button>
    </div>`;
  root.append(panel);
  const q = <T extends HTMLElement>(selector: string): T => panel.querySelector<T>(selector)!;
  /** Só mexe na página quando muda: arrastar avisa a cada passo. */
  const set = (selector: string, html: string): void => {
    const element = q(selector);
    if (element.dataset.html === html) return;
    element.dataset.html = html;
    element.innerHTML = html;
  };

  q('[data-turn]').addEventListener('click', () => decorating.turn());
  q('[data-quit]').addEventListener('click', () => decorating.stop());
  q('[data-back]').addEventListener('click', () => {
    const amount = decorating.giveBack();
    if (amount) toast(`Enfeite devolvido. +${amount.toLocaleString('pt-BR')} moedas`);
  });
  q('[data-confirm]').addEventListener('click', () => {
    const moving = decorating.state?.index !== null;
    const refusal = decorating.confirm();
    if (refusal) toast(REFUSALS[refusal]);
    else if (moving) toast('Ficou ótimo aqui!');
  });

  decorating.onChange((state) => {
    panel.hidden = !state;
    root.classList.toggle('is-decorating', !!state);
    const decoration = state && decorationById(state.id);
    if (!state || !decoration) return;
    const moving = state.index !== null;
    set('figure', decorationIcon(decoration.id));
    set('strong', decoration.name);
    set('p', state.refusal ? REFUSALS[state.refusal] : moving ? 'Arraste para mudar de lugar.' : 'Arraste para escolher o lugar.');
    q('p').classList.toggle('refused', !!state.refusal);
    q('[data-back]').hidden = !moving;
    // Presente não tem preço: guarda e coloca de novo quando quiser.
    set('[data-back]', decoration.gift ? 'Guardar' : `Devolver ${coins(decoration.cost)}`);
    set('[data-confirm]', moving ? 'Deixar aqui' : decoration.gift ? 'Colocar' : `Colocar ${coins(decoration.cost)}`);
    q<HTMLButtonElement>('[data-confirm]').disabled = !!state.refusal;
  });
}
