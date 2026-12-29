import type { SaveData } from '../../shared/save';
import { TUTORIAL } from '../config/game';
import { tutorialStep, type TutorialStep } from '../gameplay/tutorial';

interface Script {
  text: string;
  /** Posição entre os três passos. */
  count?: number;
  /** Onde tocar, do mais específico ao mais geral: vale o primeiro que estiver na tela. */
  targets: readonly string[];
}

const toolbar = (panel: string): string => `.toolbar [data-panel="${panel}"]`;
const tab = (id: string): string => `#drawer [data-tab="${id}"][aria-selected="false"]`;
const FISH_TARGETS = ['#drawer [data-action="cast"]', tab('fish'), toolbar('fishing')];

const SCRIPT: Record<TutorialStep, Script> = {
  welcome: {
    text: 'Que bom que você chegou! Eu sou o Nico, pesco aqui desde menino. A vila anda quieta demais. Quer aprender a viver do mar comigo?',
    targets: [],
  },
  fish: {
    count: 1,
    text: 'Toque em Pescar e depois em Lançar. Quando a boia afundar, toque na tela para fisgar. Aí segure para a barra verde subir, solte para ela descer, e mantenha o peixe dentro dela.',
    targets: FISH_TARGETS,
  },
  sell: {
    count: 2,
    text: 'Que beleza de peixe! Agora abra o Mercado e venda. Se quiser pescar mais uns antes, o mar não foge.',
    targets: ['#drawer [data-action="sell"]:last-child', tab('sell'), toolbar('market')],
  },
  build: {
    count: 3,
    text: 'Viu só? O mar paga bem. Agora abra Construções e erga o seu Mercado, para os moradores fazerem encomendas.',
    targets: ['#drawer [data-action="place"][data-arg="market"]', tab('buildings'), toolbar('build')],
  },
  earn: {
    count: 3,
    text: 'O próximo passo é erguer o Mercado, mas ainda faltam umas moedas. Pesque e venda mais um pouco, sem pressa.',
    targets: FISH_TARGETS,
  },
  farewell: {
    text: `A obra começou! Daqui a pouco chegam os primeiros pedidos. Em Metas você vê o que fazer depois. Fique com estas ${TUTORIAL.gift.quantity} minhocas, e me procure na Loja de Pesca quando quiser.`,
    targets: [],
  },
};

const NICO = `<svg class="portrait" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="32" fill="#8fdbe0"/>
  <path d="M10 64C10 50 20 46 32 46S54 50 54 64Z" fill="#2f9c95"/>
  <circle cx="32" cy="33" r="15" fill="#f2c29b"/>
  <path d="M17 33C17 53 47 53 47 33C44 39 39 38 32 38S20 39 17 33Z" fill="#e6e3da"/>
  <path d="M27 43Q32 47 37 43" stroke="#a8604a" stroke-width="2" stroke-linecap="round" fill="none"/>
  <circle cx="26.5" cy="31" r="2" fill="#2d2019"/><circle cx="37.5" cy="31" r="2" fill="#2d2019"/>
  <path d="M20 24C20 8 44 8 44 24Z" fill="#f5bd45"/><path d="M11 24Q32 16 53 24Q32 31 11 24Z" fill="#e0a02c"/>
</svg>`;

export interface Guide {
  render(save: SaveData): void;
  /** Reaplica o destaque depois que a interface muda. */
  highlight(): void;
}

/** Seu Nico acompanha os primeiros minutos: diz o próximo passo e destaca onde tocar. */
export function mountGuide(root: HTMLElement, actions: { start(): void; finish(): void }): Guide {
  const box = document.createElement('section');
  box.className = 'guide panel-box';
  box.setAttribute('aria-label', 'Tutorial');
  box.hidden = true;
  box.innerHTML = `${NICO}<div><header><strong>Seu Nico</strong><small></small></header><p role="status"></p><div class="row"></div></div>`;
  root.append(box);
  let step: TutorialStep | null = null;

  box.addEventListener('click', (event) => {
    const choice = (event.target as Element).closest<HTMLElement>('[data-guide]')?.dataset.guide;
    if (choice === 'start') actions.start();
    if (choice === 'finish') actions.finish();
  });

  const highlight = (): void => {
    const placing = !root.querySelector<HTMLElement>('.placing')!.hidden;
    const targets = step && !placing ? SCRIPT[step].targets : [];
    const next = targets.map((t) => root.querySelector(t)).find((t) => t !== null) ?? null;
    for (const old of root.querySelectorAll('.guide-target')) if (old !== next) old.classList.remove('guide-target');
    next?.classList.add('guide-target');
  };

  return {
    highlight,
    render(save) {
      const next = tutorialStep(save);
      if (next !== step) {
        step = next;
        box.hidden = !step;
        if (step) {
          const { text, count } = SCRIPT[step];
          box.querySelector('p')!.textContent = text;
          box.querySelector('small')!.textContent = count ? `Passo ${count} de 3` : '';
          box.querySelector('.row')!.innerHTML =
            step === 'welcome'
              ? '<button type="button" class="action" data-guide="start">Vamos lá!</button><button type="button" class="action secondary" data-guide="finish">Já sei jogar</button>'
              : step === 'farewell'
                ? '<button type="button" class="action" data-guide="finish">Valeu, Nico!</button>'
                : '<button type="button" class="skip" data-guide="finish">Pular tutorial</button>';
        }
      }
      highlight();
    },
  };
}
