import { now as clock } from '../core/clock';
import type { SaveData } from '../../shared/save';
import { GAME_NAME } from '../config/game';
import type { GameActions } from '../app/actions';
import type { Store } from '../core/Store';
import { MAX_HEARTS } from '../config/friendship';
import { PLACES, type PlaceId } from '../config/village';
import { RESIDENTS } from '../data/residents';
import { AREAS } from '../config/areas';
import { ROADS } from '../config/roads';
import { areaById, freeLots } from '../gameplay/areas';
import { canGift, heartsOf, linesOf } from '../gameplay/friendship';
import { canDeliver } from '../gameplay/orders';
import { activeGoals, goalProgress } from '../gameplay/goals';
import { cropOf, isRipe } from '../gameplay/garden';
import { incomeState } from '../gameplay/income';
import { readyNews, sentence } from '../gameplay/news';
import { pantryItem } from '../gameplay/pantry';
import { levelFromXp } from '../gameplay/progression';
import { seaById } from '../gameplay/seas';
import { unlocksAt } from '../gameplay/unlocks';
import { mountCoinCounter } from './CoinCounter';
import { mountDecoratingView, type DecoratingPort } from './DecoratingView';
import { mountFishingView, type FishingPort } from './FishingView';
import { formatDuration } from './format';
import { goalIcon } from './goalIcon';
import { mountGuide } from './Guide';
import { mountSocialView, type SocialPort } from './SocialView';
import { ICONS } from './icons';
import { portrait } from './portrait';
import { unlockCard } from './unlockCard';
import { areaPanel, buildingArt, buildingName, buildingPanel, friendPanel, hearts, PANELS, placePanel, type Panel } from './panels/index';

export interface CameraActions {
  toggleSound(channel: 'music' | 'effects'): boolean;
  soundOn(channel: 'music' | 'effects'): boolean;
  click(): void;
  zoomIn(): void;
  zoomOut(): void;
  resetCamera(): void;
  setPlacing(placing: boolean): void;
  /** Enquadra uma área nova. */
  showArea(id: string): void;
  /** Aproxima a câmera se os canteiros estiverem pequenos demais para o dedo; diz se precisou. */
  approachGarden(): boolean;
}

export interface Hud {
  /** Clique em um terreno na cena. */
  tapLot(lotId: string): void;
  tapPlace(placeId: string): void;
  /** Clique no Barco da Festa. */
  tapFestival(): void;
  tapResident(residentId: string): void;
  /** Durante uma visita, os moradores só cumprimentam. */
  greet(residentId: string): void;
  tapPlot(index: number): void;
  tapDecoration(index: number): void;
  /** Placa de uma área ainda fechada. */
  tapArea(id: string): void;
}

const GREETINGS = ['Visita! Que alegria.', 'Fique o tempo que quiser.', 'Essa vila é linda, não é?', 'Leve um abraço para a sua ilha.'];

const el = <T extends HTMLElement>(root: ParentNode, selector: string): T => root.querySelector<T>(selector)!;

/** Interface HTML sobre o canvas. Não conhece Three.js. */
export function mountHud(
  root: HTMLElement,
  store: Store<SaveData>,
  fishing: FishingPort,
  decorating: DecoratingPort,
  game: GameActions,
  view: CameraActions,
  social: SocialPort,
): Hud {
  root.innerHTML = `
    <header class="top">
      <div class="brand">
        <h1 class="sr">${GAME_NAME}</h1>
        <div class="level">
          <span class="badge" data-level></span>
          <div class="xp">
            <div class="bar" role="progressbar" aria-label="Experiência" aria-valuemin="0"><i data-xp-fill></i></div>
            <small data-xp-text></small>
          </div>
        </div>
      </div>
      <button type="button" class="next-goal panel-box" data-panel="goals" hidden><figure></figure><div><small>Próxima meta</small><span></span></div></button>
      <div class="coins panel-box" title="Moedas"></div>
    </header>

    <div class="camera-controls">
      <button type="button" class="panel-box" data-social aria-label="Amigos e conta" title="Amigos e conta">${ICONS.friends}<b class="dot" hidden></b></button>
      <button type="button" class="panel-box" data-options aria-label="Ajustes" title="Ajustes" aria-expanded="false" aria-controls="options">${ICONS.options}</button>
      <div class="zoom panel-box">
        <button type="button" data-camera="zoomIn" aria-label="Aproximar" title="Aproximar">${ICONS.plus}</button>
        <button type="button" data-camera="zoomOut" aria-label="Afastar" title="Afastar">${ICONS.minus}</button>
        <button type="button" data-camera="resetCamera" aria-label="Centralizar a vila" title="Centralizar (R)">${ICONS.home}</button>
      </div>
      <div class="options panel-box" id="options" hidden>
        <button type="button" data-sound="music">${ICONS.music}Música</button>
        <button type="button" data-sound="effects" title="Sons do mar e efeitos">${ICONS.speaker}Sons</button>
      </div>
    </div>

    <section class="drawer panel-box" id="drawer" hidden>
      <header><button type="button" data-back aria-label="Voltar" title="Voltar" hidden>${ICONS.back}</button><span class="emblem" aria-hidden="true"></span><h2></h2><button type="button" data-close aria-label="Fechar">${ICONS.close}</button></header>
      <div class="tabs" role="tablist"></div>
      <p></p>
      <ul></ul>
    </section>

    <div class="toast panel-box" role="status" hidden></div>

    <div class="talk panel-box" role="status" hidden><figure></figure><div><header><strong></strong><small></small></header><div class="bond"></div><p></p><div class="row"></div></div></div>

    <div class="level-up panel-box" role="status" hidden><span class="medal" aria-hidden="true"></span><strong></strong><p></p><ul></ul><button type="button" class="action" data-dismiss>Continuar</button></div>

    <div class="placing panel-box" hidden><span>Toque em um terreno marcado.</span><button type="button" class="action secondary" data-cancel>Cancelar</button></div>

    <nav class="toolbar" aria-label="Ações da vila">
      ${PANELS.map((p) => `<button type="button" data-panel="${p.id}" aria-expanded="false" aria-controls="drawer"><i class="disc" aria-hidden="true">${p.art}</i><span>${p.label}</span><b class="dot" hidden></b></button>`).join('')}
    </nav>`;

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-sound]')) {
    button.setAttribute('aria-pressed', String(view.soundOn(button.dataset.sound as 'music' | 'effects')));
  }
  const coinCounter = mountCoinCounter(root);
  const drawer = el<HTMLElement>(root, '#drawer');
  const guide = mountGuide(root, {
    start: () => game.startTutorial(),
    finish: () => {
      game.finishTutorial();
      toast('Você ganhou minhocas! Com elas, o peixe morde mais rápido.');
    },
  });
  let open: Panel | null = null;
  let tab = '';
  /** Painéis por onde o jogador passou até este, com o ponto da lista em que estava. */
  let trail: { panel: Panel; tab: string; scroll: number }[] = [];
  /** Painel e aba na tela, para voltar ao topo da lista só quando eles mudam. */
  let shown = '';
  let placing: string | null = null;
  /** Mar que o jogador está olhando na carta. */
  let chartSea: string | undefined;

  const setPlacing = (buildingId: string | null): void => {
    placing = buildingId;
    el<HTMLElement>(root, '.placing').hidden = !buildingId;
    view.setPlacing(!!buildingId);
    guide.highlight();
  };

  const context = () => {
    const save = store.get();
    return { save, level: levelFromXp(save.player.totalXp).level, now: clock(), sea: chartSea };
  };

  const renderDrawer = (): void => {
    drawer.hidden = !open;
    if (!open) {
      shown = '';
      trail = [];
    }
    el<HTMLElement>(drawer, '[data-back]').hidden = !trail.length;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-panel]')) {
      button.setAttribute('aria-expanded', String(button.dataset.panel === open?.id));
    }
    if (!open) {
      // Sem o painel, o destaque volta para a barra.
      el(drawer, 'ul').innerHTML = el(drawer, '.tabs').innerHTML = '';
      return guide.highlight();
    }
    const data = context();
    const current = open.tabs.find((t) => t.id === tab) ?? open.tabs[0]!;
    el(drawer, '.tabs').innerHTML =
      open.tabs.length > 1
        ? open.tabs
            .map((t) => `<button type="button" role="tab" data-tab="${t.id}" aria-selected="${t.id === current.id}">${t.label}</button>`)
            .join('')
        : '';
    const lot = open.id.startsWith('lot:') ? open.id.slice(4) : '';
    el(drawer, 'h2').textContent = lot ? buildingName(data.save, lot) : open.label;
    el(drawer, '.emblem').innerHTML = lot ? buildingArt(data.save, lot) : open.art;
    drawer.dataset.showing = `${open.id}-${current.id}`;
    el(drawer, 'p').textContent = current.notice(data);
    const list = el(drawer, 'ul');
    list.innerHTML = current.render(data);
    if (shown !== `${open.id}/${current.id}`) list.scrollTop = 0;
    shown = `${open.id}/${current.id}`;
    guide.highlight();
  };

  const openPanel = (panel: Panel | null): void => {
    open = panel;
    trail = [];
    chartSea = undefined;
    tab = panel?.initialTab?.(context()) ?? panel?.tabs[0]?.id ?? '';
  };

  /** Uma ação do painel pode abrir outro: guarda de onde o jogador veio. */
  const following = (button: Element, act: () => void): void => {
    const path = trail;
    const from = open && drawer.contains(button) ? { panel: open, tab, scroll: el(drawer, 'ul').scrollTop } : null;
    act();
    if (!from || !open) return;
    trail = open.id === from.panel.id ? path : [...path, from];
    if (trail.length) renderDrawer();
  };

  const goBack = (): void => {
    const last = trail.at(-1);
    if (!last) return;
    trail = trail.slice(0, -1);
    open = last.panel;
    tab = last.tab;
    renderDrawer();
    el(drawer, 'ul').scrollTop = last.scroll;
  };

  /** Meta cujo desenho está na tela: ele só é refeito quando ela muda. */
  let pictured = '';
  /** Bolinhas da barra e a meta em destaque. */
  const renderAlerts = (): void => {
    const data = context();
    for (const panel of PANELS) {
      const count = panel.badge?.(data) ?? 0;
      const dot = el<HTMLElement>(root, `.toolbar [data-panel="${panel.id}"] .dot`);
      dot.hidden = count === 0;
      dot.textContent = String(count);
    }
    const goals = activeGoals(data.save);
    const goal = goals.find((g) => goalProgress(data.save, g, data.now).done) ?? goals[0];
    const box = el<HTMLElement>(root, '.next-goal');
    box.hidden = !goal;
    if (!goal) return;
    const { have, need, done } = goalProgress(data.save, goal, data.now);
    el(box, 'span').textContent = done ? `${goal.text}: receba o prêmio!` : `${goal.text} (${have}/${need})`;
    box.classList.toggle('done', done);
    if (pictured !== goal.id) el(box, 'figure').innerHTML = goalIcon(goal.objective);
    pictured = goal.id;
  };
  window.setInterval(renderAlerts, 500);

  /** Primeiro nível ainda não visto: a tela pode esperar a vez e juntar mais de um. */
  let unseenFrom = 0;
  const celebrate = (from: number, level: number): void => {
    const box = el<HTMLElement>(root, '.level-up');
    if (box.hidden) unseenFrom = from;
    el(box, 'strong').textContent = `Nível ${level}!`;
    el(box, '.medal').textContent = String(level);
    const news = Array.from({ length: level - unseenFrom + 1 }, (_, i) => unlocksAt(unseenFrom + i)).flat();
    el(box, 'p').textContent = news.length ? 'Novidades na vila:' : 'Sua barra de pesca ficou um pouco maior.';
    el(box, 'ul').innerHTML = news.map(unlockCard).join('');
    box.hidden = false;
  };

  let toastTimer = 0;
  const toast = (message: string): void => {
    const box = el<HTMLElement>(root, '.toast');
    box.textContent = message;
    box.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (box.hidden = true), 3200);
  };

  let talkTimer = 0;
  const hideTalk = (): void => {
    el<HTMLElement>(root, '.talk').hidden = true;
  };
  let lineIndex = 0;
  const talk = (residentId: string): void => {
    const resident = RESIDENTS.find((r) => r.id === residentId);
    if (!resident) return;
    const { heart } = game.chat(residentId);
    const { save, now } = context();
    const box = el<HTMLElement>(root, '.talk');
    const ready = save.orders.some((o) => o.customerId === residentId && canDeliver(save, o, now));
    el(box, 'figure').innerHTML = portrait(residentId);
    el(box, 'strong').textContent = resident.name;
    el(box, 'small').textContent = resident.role;
    const lines = linesOf(save, residentId, now);
    el(box, '.bond').innerHTML = hearts(heartsOf(save, residentId));
    el(box, 'p').textContent = heart
      ? 'Que bom ter você por perto! Senta aqui, quero contar uma coisa.'
      : ready
        ? 'Vi que você já tem o meu pedido!'
        : (lines[lineIndex++ % lines.length] ?? '');
    // Durante o tutorial, um assunto por vez.
    const social = save.tutorial === 'done';
    const button = (name: string, arg: string, label: string): string =>
      `<button type="button" class="action" data-action="${name}" data-arg="${arg}">${label}</button>`;
    el(box, '.row').innerHTML =
      (ready ? button('orders', '', 'Entregar') : '') +
      (residentId === 'nico' ? button('visit', 'tackle', 'Ver a loja') : '') +
      (residentId === 'bento' ? button('visit', 'restaurant', 'Ver o restaurante') : '') +
      (social && canGift(save, residentId, now) ? button('friend', residentId, 'Dar presente') : '') +
      (social && heartsOf(save, residentId) ? button('story', residentId, 'História') : '');
    box.hidden = false;
    window.clearTimeout(talkTimer);
    talkTimer = window.setTimeout(hideTalk, 8000);
  };

  /** Quem recebe o jogador de volta conta o que ficou pronto. */
  const welcomeBack = (): void => {
    const { save, now } = context();
    const news = save.tutorial === 'done' ? readyNews(save, now) : [];
    if (!news.length) return;
    const box = el<HTMLElement>(root, '.talk');
    el(box, 'figure').innerHTML = portrait('cida');
    el(box, 'strong').textContent = 'Dona Cida';
    el(box, 'small').textContent = el(box, '.bond').textContent = '';
    el(box, 'p').textContent = `Que bom ver você de novo! Olha só: ${sentence(news)}.`;
    el(box, '.row').innerHTML = '';
    box.hidden = false;
    window.clearTimeout(talkTimer);
    talkTimer = window.setTimeout(hideTalk, 9000);
  };

  const gather = (index?: number): void => {
    const { gathered, xp } = game.harvest(index);
    const items = Object.entries(gathered).map(([id, n]) => `${n}× ${pantryItem(id)?.name ?? id}`);
    if (items.length) toast(`Colheita: ${sentence(items)}. +${xp} XP`);
  };

  const openTab = (panelId: string, at: string): void => {
    fishing.stop();
    hideTalk();
    openPanel(PANELS.find((p) => p.id === panelId)!);
    tab = at;
    renderDrawer();
  };

  const visit = (placeId: string): void => {
    if (!Object.hasOwn(PLACES, placeId)) return;
    fishing.stop();
    hideTalk();
    openPanel(placePanel(placeId as PlaceId));
    renderDrawer();
  };

  const openFriend = (residentId: string, at: 'gift' | 'story'): void => {
    const panel = friendPanel(residentId);
    if (!panel) return;
    fishing.stop();
    hideTalk();
    openPanel(panel);
    tab = at;
    renderDrawer();
  };

  const give = (residentId: string, key: string): void => {
    const name = RESIDENTS.find((r) => r.id === residentId)?.name ?? '';
    const { taste, heart } = game.gift(residentId, key);
    if (!taste) return;
    const joy = taste === 'loved' ? 'adorou! É das coisas preferidas' : taste === 'liked' ? 'gostou muito' : 'agradeceu com um sorriso';
    if (!heart) return toast(`${name} ${joy}.`);
    toast(heart === MAX_HEARTS ? `${name} ${joy}. Vocês são melhores amigos, e tem um presente para a vila!` : `${name} ${joy}. Mais um coração!`);
    openFriend(residentId, 'story');
  };

  const openLot = (lotId: string): void => {
    openPanel(buildingPanel(lotId));
    renderDrawer();
  };

  const runAction = (name: string, arg: string, quantity: number): void => {
    if (name === 'sell') {
      const { coins, xp } = game.sell(arg, quantity);
      if (coins) toast(`Vendido por ${coins} moedas. +${xp} XP`);
    } else if (name === 'expedition') {
      game.startExpedition(arg);
    } else if (name === 'collect') {
      if (game.isStorageFull()) return toast('Estoque cheio. Venda ou produza antes de recolher.');
      const { catches, xp } = game.collectExpedition();
      if (catches.length) toast(`A expedição trouxe ${catches.length} peixes. +${xp} XP`);
    } else if (name === 'cast') {
      if (game.isStorageFull()) return toast('Estoque cheio. Venda ou produza antes de pescar.');
      if (arg) game.chooseSea(arg);
      open = null;
      renderDrawer();
      fishing.cast();
    } else if (name === 'place') {
      if (!freeLots(store.get(), clock()).length) return toast('Todos os terrenos estão ocupados. Abra uma área nova em Terrenos.');
      open = null;
      renderDrawer();
      setPlacing(arg);
    } else if (name === 'clear-area') {
      if (!game.clearArea(arg).refusal) toast('O Tonho já pegou a foice e foi abrir o caminho!');
    } else if (name === 'improve-roads') {
      if (!game.improveRoads().refusal) toast('O Tonho juntou a turma e começou a obra nas estradas!');
    } else if (name === 'see-area') {
      open = null;
      renderDrawer();
      view.showArea(arg);
    } else if (name === 'open') {
      openLot(arg);
    } else if (name === 'renovate') {
      game.renovate(arg);
      toast(`${buildingName(store.get(), arg)}: reforma começou!`);
    } else if (name === 'produce') {
      const [lotId = '', key = ''] = arg.split('|');
      game.produce(lotId, key, quantity);
    } else if (name === 'gather') {
      const result = game.collectProduction(arg);
      if (result.quantity) toast(`Recolhido: ${result.quantity} produtos. +${result.xp} XP`);
    } else if (name === 'income') {
      const { coins } = game.collectIncome(arg);
      if (coins) toast(`Recolhido: ${coins} moedas.`);
    } else if (name === 'honey') {
      const { honey } = game.collectHoney(arg);
      if (honey) toast(honey === 1 ? 'Um pote de mel na despensa!' : `${honey} potes de mel na despensa!`);
    } else if (name === 'deliver') {
      const { coins, xp } = game.deliver(Number(arg));
      if (coins) toast(`Encomenda entregue! +${coins} moedas, +${xp} XP`);
    } else if (name === 'dismiss') {
      game.dismiss(Number(arg));
    } else if (name === 'upgrade') {
      game.buyUpgrade(arg);
      toast('Melhoria instalada!');
    } else if (name === 'decorate') {
      open = null;
      renderDrawer();
      hideTalk();
      decorating.start(arg);
    } else if (name === 'bait') {
      game.buyBait(arg);
      toast('Isca comprada!');
    } else if (name === 'use-bait') {
      game.selectBait(arg);
    } else if (name === 'dish') {
      const { coins, xp } = game.sellDish(arg, quantity);
      if (coins) toast(`O Bento pagou ${coins} moedas. +${xp} XP`);
    } else if (name === 'visit') {
      visit(arg);
    } else if (name === 'friend' || name === 'story') {
      openFriend(arg, name === 'story' ? 'story' : 'gift');
    } else if (name === 'gift') {
      const [residentId = '', key = ''] = arg.split('|');
      give(residentId, key);
    } else if (name === 'orders') {
      hideTalk();
      openPanel(PANELS.find((p) => p.id === 'market')!);
      renderDrawer();
    } else if (name === 'plant') {
      game.plant(arg, quantity);
    } else if (name === 'harvest') {
      gather(arg === '' ? undefined : Number(arg));
    } else if (name === 'buy-plot') {
      game.buyPlot();
      toast('Canteiro novo na horta!');
    } else if (name === 'cook') {
      game.cook(arg);
      toast('Panela no fogo!');
    } else if (name === 'serve') {
      const { served, xp } = game.serve();
      if (served.length) toast(`Pronto: ${sentence(served.map((id) => pantryItem(id)?.name ?? id))}. +${xp} XP`);
    } else if (name === 'buy-stove') {
      game.buyStove();
      toast('Fogão novo na Cozinha!');
    } else if (name === 'sell-pantry') {
      const { coins, xp } = game.sellFromPantry(arg, quantity);
      if (coins) toast(`Vendido por ${coins} moedas. +${xp} XP`);
    } else if (name === 'contribute') {
      const [id = '', index] = arg.split('|');
      const { coins, xp, finished } = game.contribute(id, Number(index));
      if (finished) toast('Festa completa! Um enfeite novo está esperando um lugar na vila.');
      else if (coins) toast(`A festa agradece! +${coins} moedas, +${xp} XP`);
    } else if (name === 'chart') {
      if (!game.buyChart(arg).refusal) toast(`Carta náutica na mão! Próxima parada: ${seaById(arg)!.name}.`);
    } else if (name === 'see-sea') {
      chartSea = arg;
      renderDrawer();
      el(drawer, `[data-action="see-sea"][data-arg="${arg}"]`).focus({ preventScroll: true });
    } else if (name === 'send-boat') {
      game.chooseSea(arg);
      tab = 'boat';
      renderDrawer();
    } else if (name === 'claim') {
      const { goal } = game.claimGoal(arg);
      if (goal) toast(`Meta concluída! +${goal.coins} moedas, +${goal.xp} XP`);
    }
  };

  const closeAll = (): void => {
    friends.close();
    fishing.stop();
    decorating.stop();
    if (placing) setPlacing(null);
    open = null;
  };

  const showOptions = (visible: boolean): void => {
    el<HTMLElement>(root, '.options').hidden = !visible;
    el(root, '[data-options]').setAttribute('aria-expanded', String(visible));
  };
  // Tocar em qualquer outro lugar fecha os ajustes.
  window.addEventListener('pointerdown', (event) => {
    if (!(event.target as Element).closest?.('.camera-controls')) showOptions(false);
  });

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    view.click();
    coinCounter.from(button.getBoundingClientRect());
    const channel = button.dataset.sound as 'music' | 'effects' | undefined;
    if (channel) button.setAttribute('aria-pressed', String(view.toggleSound(channel)));
    const { panel, camera, action, arg, quantity } = button.dataset;
    if ('dismiss' in button.dataset) el<HTMLElement>(root, '.level-up').hidden = true;
    if (button.dataset.tab) {
      tab = button.dataset.tab;
      renderDrawer();
    }
    if (camera) view[camera as 'zoomIn' | 'zoomOut' | 'resetCamera']();
    if (action) following(button, () => runAction(action, arg ?? '', Number(quantity)));
    if ('back' in button.dataset) goBack();
    if ('cancel' in button.dataset) setPlacing(null);
    if ('options' in button.dataset) showOptions(button.getAttribute('aria-expanded') === 'false');
    if ('social' in button.dataset) friends.toggle();
    if (panel) {
      const same = open?.id === panel;
      closeAll();
      hideTalk();
      openPanel(same ? null : (PANELS.find((p) => p.id === panel) ?? null));
    }
    if ('close' in button.dataset) open = null;
    if (panel || 'close' in button.dataset) renderDrawer();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    showOptions(false);
    closeAll();
    renderDrawer();
  });

  // Atualiza só os cronômetros; redesenha o painel quando algum termina.
  window.setInterval(() => {
    const now = clock();
    let finished = false;
    for (const element of root.querySelectorAll<HTMLElement>('[data-until]')) {
      const left = Number(element.dataset.until) - now;
      if (left > 0) element.textContent = formatDuration(left);
      else finished = true;
    }
    // Uma vez só, mesmo com vários canteiros prontos no mesmo instante.
    if (finished) renderDrawer();
    // O cofre aberto na tela sobe junto com o tempo.
    const box = root.querySelector<HTMLElement>('[data-income]');
    const placed = box && store.get().buildings.find((b) => b.lotId === box.dataset.income);
    if (!box || !placed) return;
    const amount = String(incomeState(store.get(), placed, now)?.amount ?? 0);
    if (box.textContent === amount) return;
    if (box.textContent === '0') renderDrawer();
    else box.textContent = amount;
  }, 250);

  // Avisos quando algo termina em segundo plano.
  let pending = new Set<string>();
  window.setInterval(() => {
    const save = store.get();
    const now = clock();
    const running = new Set<string>();
    const done: string[] = [];
    const track = (key: string, endsAt: number, message: string): void => {
      if (endsAt > now) running.add(key);
      else if (pending.has(key)) done.push(message);
    };
    if (save.expedition) track('trip', save.expedition.endsAt, 'O barco voltou! Recolha em Pescar.');
    for (const b of save.buildings) {
      const name = buildingName(save, b.lotId);
      track(`work:${b.lotId}`, b.readyAt, `${name}: obra concluída!`);
      if (b.upgradedAt) track(`renovation:${b.lotId}:${b.level}`, b.upgradedAt, `${name}: agora no nível ${b.level}!`);
      if (b.job) track(`job:${b.lotId}`, b.job.endsAt, `${name}: produção pronta!`);
    }
    for (const { id, name } of AREAS) track(`area:${id}`, save.areas[id] ?? 0, `${name}: o caminho está aberto!`);
    track(`roads:${save.roads.level}`, save.roads.upgradedAt, `Estradas novas: ${ROADS[save.roads.level - 1]!.name}!`);
    for (const plot of save.garden) {
      const crop = cropOf(plot);
      if (crop) track(`crop:${crop.id}:${plot.readyAt}`, plot.readyAt, `${crop.name}: hora de colher!`);
    }
    for (const job of save.kitchen.jobs) track(`dish:${job.dishId}:${job.endsAt}`, job.endsAt, `${pantryItem(job.dishId)?.name ?? 'Prato'}: está no ponto!`);
    pending = running;
    if (done.length) {
      toast([...new Set(done)].join(' '));
      renderDrawer();
    }
  }, 500);

  mountFishingView(root, fishing, () => {
    if (game.isStorageFull()) toast('Estoque cheio. Guarde a vara para vender ou produzir.');
    return !game.isStorageFull();
  });
  mountDecoratingView(root, decorating, toast);
  const friends = mountSocialView(root, social, toast, () => {
    closeAll();
    hideTalk();
    renderDrawer();
  });

  let knownLevel = context().level;
  store.subscribe((save) => {
    const info = levelFromXp(save.player.totalXp);
    if (info.level > knownLevel) celebrate(knownLevel + 1, info.level);
    knownLevel = info.level;
    coinCounter.set(save.player.coins);
    el(root, '[data-level]').textContent = String(info.level);
    el(root, '[data-level]').setAttribute('aria-label', `Nível ${info.level}`);
    el(root, '[data-xp-fill]').style.width = `${info.ratio * 100}%`;
    el(root, '[data-xp-text]').textContent = info.xpForNext ? `${info.xpIntoLevel.toLocaleString('pt-BR')} / ${info.xpForNext.toLocaleString('pt-BR')} XP` : 'Nível máximo';
    const bar = el(root, '.bar');
    bar.setAttribute('aria-valuemax', String(info.xpForNext));
    bar.setAttribute('aria-valuenow', String(info.xpIntoLevel));
    renderDrawer();
    guide.render(save);
    renderAlerts();
  });

  welcomeBack();

  return {
    greet(residentId) {
      const resident = RESIDENTS.find((r) => r.id === residentId);
      if (resident) toast(`${resident.name}: ${GREETINGS[lineIndex++ % GREETINGS.length]}`);
    },
    tapPlot(index) {
      if (placing || view.approachGarden()) return;
      const plot = store.get().garden[index];
      if (plot && isRipe(plot, clock())) return gather(index);
      fishing.stop();
      openPanel(PANELS.find((p) => p.id === 'garden')!);
      tab = 'plots';
      renderDrawer();
    },
    tapDecoration(index) {
      if (placing) return;
      closeAll();
      renderDrawer();
      hideTalk();
      decorating.edit(index);
    },
    tapArea(id) {
      if (placing || !areaById(id)) return;
      fishing.stop();
      hideTalk();
      openPanel(areaPanel(id));
      renderDrawer();
    },
    tapFestival() {
      if (!placing) openTab('goals', 'festivals');
    },
    tapPlace(placeId) {
      if (!placing) visit(placeId);
    },
    tapResident(residentId) {
      if (!placing) talk(residentId);
    },
    tapLot(lotId) {
      const occupied = store.get().buildings.some((b) => b.lotId === lotId);
      if (placing) {
        if (occupied) return;
        const { refusal } = game.build(placing, lotId);
        if (!refusal) toast('Obra iniciada!');
        setPlacing(null);
      } else if (occupied) {
        fishing.stop();
        openLot(lotId);
      }
    },
  };
}
