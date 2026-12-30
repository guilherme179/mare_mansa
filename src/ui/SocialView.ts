/** Conta, amigos e visitas. Fica fora dos painéis comuns: eles se redesenham sozinhos, e aqui há campos de texto. */
import type { FriendInfo, PlayerInfo, Treat } from '../../shared/api';
import { SOCIAL } from '../config/social';
import { sentence } from '../gameplay/news';
import { ApiFailure, type FailureCode } from '../services/ApiClient';
import type { CloudStatus, FriendList } from '../services/Cloud';
import { ICONS } from './icons';
import { action, card } from './panels/common';

export interface SocialPort {
  readonly player: PlayerInfo | null;
  readonly status: CloudStatus;
  readonly treats: readonly Treat[];
  onChange(listener: () => void): void;
  signUp(name: string, password: string): Promise<{ recovery: string }>;
  logIn(name: string, password: string): Promise<void>;
  recover(name: string, recovery: string, password: string): Promise<{ recovery: string }>;
  logOut(): Promise<void>;
  deleteAccount(password: string): Promise<void>;
  friends(): Promise<FriendList>;
  addFriend(code: string): Promise<FriendList>;
  removeFriend(id: number): Promise<FriendList>;
  openTreats(): Promise<{ coins: number }>;
  leaveTreat(id: number): Promise<{ coins: number; xp: number }>;
  /** Leva a cena até a vila do amigo; resolve quando ela chegou. */
  visit(id: number): Promise<FriendInfo>;
  goHome(): void;
}

const MESSAGES: Record<FailureCode, string> = {
  offline: 'Sem ligação com o servidor agora. O jogo continua guardado neste aparelho.',
  server: 'O servidor tropeçou em alguma coisa. Tente de novo daqui a pouco.',
  'bad-request': 'Algo veio faltando. Confira os campos.',
  'signed-out': 'Sua conta saiu deste aparelho. Entre de novo.',
  'not-found': 'Não encontrei essa vila.',
  'too-many': 'Foram muitas tentativas. Descanse uns minutos e volte.',
  'too-big': 'Isso é grande demais para enviar.',
  'name-taken': 'Já existe uma vila com esse nome. Tente outro.',
  'bad-name': `O nome precisa ter de ${SOCIAL.name.min} a ${SOCIAL.name.max} letras ou números.`,
  'bad-password': `A senha precisa ter pelo menos ${SOCIAL.password.min} caracteres.`,
  'wrong-login': 'Nome ou senha não conferem.',
  'wrong-recovery': 'Nome ou código de recuperação não conferem.',
  'own-code': 'Esse código é o seu! Passe para um amigo.',
  'unknown-code': 'Nenhuma vila tem esse código. Confira letra por letra.',
  'friends-full': 'Uma das duas vilas já tem amigos demais.',
  'already-treated': 'Você já deixou um agrado aqui hoje. Amanhã tem mais.',
  'treats-over': 'Os agrados de hoje acabaram. Amanhã tem mais.',
};
const messageOf = (error: unknown): string => MESSAGES[error instanceof ApiFailure ? error.code : 'server'];

const STATUS: Record<CloudStatus, string> = {
  guest: '',
  saved: 'Tudo guardado no servidor.',
  saving: 'Guardando as últimas mudanças.',
  offline: 'Sem ligação agora. Pode jogar: envio tudo quando a internet voltar.',
  'signed-out': 'Sua conta saiu deste aparelho. Entre de novo para continuar guardando.',
};

/** Nomes vêm de outras pessoas: nunca entram na página como HTML. */
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type Screen = 'signup' | 'login' | 'recover' | 'friends' | 'account' | 'delete';

const field = (name: string, label: string, attributes: string): string => `<label><span>${label}</span><input name="${name}" required ${attributes}></label>`;
const NAME = `minlength="${SOCIAL.name.min}" maxlength="${SOCIAL.name.max}" autocomplete="username" spellcheck="false"`;
const newPassword = `type="password" minlength="${SOCIAL.password.min}" maxlength="${SOCIAL.password.max}" autocomplete="new-password"`;
const OLD_PASSWORD = 'type="password" autocomplete="current-password"';
const submit = (label: string): string => `<button type="submit" class="action">${label}</button>`;
const link = (screen: Screen, label: string): string => `<button type="button" class="link" data-screen="${screen}">${label}</button>`;

const FORMS: Partial<Record<Screen, string>> = {
  signup: `<p>Com uma conta, sua vila fica guardada e você visita a dos amigos. Sem conta, o jogo continua igual, salvo só neste aparelho.</p>
    <form data-form="signup">${field('name', 'Nome da vila (não precisa ser o seu)', NAME)}${field('password', 'Senha', newPassword)}${submit('Criar conta')}</form>`,
  login: `<p>A vila desta conta aparece no lugar da que está neste aparelho.</p>
    <form data-form="login">${field('name', 'Nome da vila', NAME)}${field('password', 'Senha', OLD_PASSWORD)}${submit('Entrar')}</form>${link('recover', 'Esqueci a senha')}`,
  recover: `<p>Use o código que apareceu quando você criou a conta.</p>
    <form data-form="recover">${field('name', 'Nome da vila', NAME)}${field('recovery', 'Código de recuperação', 'autocomplete="off" autocapitalize="characters" spellcheck="false"')}${field('password', 'Senha nova', newPassword)}${submit('Trocar a senha')}</form>${link('login', 'Lembrei a senha')}`,
  delete: `<p>Isto apaga a conta, os amigos e a cópia do servidor, e não tem volta. A vila continua neste aparelho.</p>
    <form data-form="delete">${field('password', 'Sua senha', OLD_PASSWORD)}${submit('Apagar a conta')}</form>${link('account', 'Voltar')}`,
};

export interface SocialView {
  toggle(): void;
  close(): void;
}

export function mountSocialView(root: HTMLElement, social: SocialPort, toast: (message: string) => void, onOpen: () => void): SocialView {
  const panel = document.createElement('section');
  panel.className = 'social panel-box';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Amigos e conta');
  panel.innerHTML = `<header><h2></h2><button type="button" data-leave aria-label="Fechar">${ICONS.close}</button></header><div class="tabs" role="tablist"></div><div class="body"></div><p class="problem" role="alert"></p>`;
  const bar = document.createElement('section');
  bar.className = 'visiting-bar panel-box';
  bar.hidden = true;
  bar.setAttribute('aria-label', 'Visita');
  root.append(panel, bar);
  const q = <T extends HTMLElement>(selector: string): T => panel.querySelector<T>(selector)!;

  let screen: Screen = 'signup';
  let list: FriendList | null = null;
  /** Código que só aparece uma vez, até o jogador dizer que guardou. */
  let recovery = '';
  /** Amigo esperando a confirmação para sair da lista. */
  let removing = 0;
  let busy = false;
  let visiting: FriendInfo | null = null;

  const problem = (text = ''): void => {
    q('.problem').textContent = text;
  };

  const treatsCard = (): string => {
    const names = [...new Set(social.treats.map((t) => t.from))].map(escapeHtml);
    if (!names.length) return '';
    const who = names.length > 3 ? `${names.slice(0, 3).join(', ')} e mais ${names.length - 3}` : sentence(names);
    return card({ title: 'Passaram por aqui!', detail: `${who} ${names.length > 1 ? 'deixaram' : 'deixou'} um agrado para você.`, side: action('open-treats', 'Abrir') });
  };

  const friendsBody = (player: PlayerInfo): string => {
    const rows = !list
      ? '<li class="empty">Procurando seus amigos.</li>'
      : list.friends.length
        ? list.friends
            .map((f) =>
              removing === f.id
                ? card({ title: `Tirar ${escapeHtml(f.name)} da lista?`, detail: 'Vocês deixam de se visitar.', side: action('remove-friend', 'Tirar', String(f.id)) + action('keep-friend', 'Deixar') })
                : card({
                    art: `<span class="badge">${f.level}</span>`,
                    title: escapeHtml(f.name),
                    detail: f.canTreat ? 'Ainda sem visita sua hoje' : 'Você já passou por lá hoje',
                    side: `${action('visit-friend', 'Visitar', String(f.id))}<button type="button" class="link" data-action="ask-remove" data-arg="${f.id}">Tirar</button>`,
                  }),
            )
            .join('')
        : '<li class="empty">Nenhum amigo ainda. Troquem os códigos para visitar a vila um do outro.</li>';
    return `<ul>${treatsCard()}${card({ title: 'Seu código', detail: `<b class="code">${player.code}</b>`, side: action('copy', 'Copiar', player.code) })}</ul>
      <form data-form="friend">${field('code', 'Código do amigo', 'maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"')}${submit('Adicionar')}</form>
      <ul>${rows}</ul>`;
  };

  const accountBody = (player: PlayerInfo): string =>
    `<ul>${card({ title: escapeHtml(player.name), detail: STATUS[social.status] })}</ul>
     <div class="row">${action('log-out', 'Sair da conta')}</div>${link('delete', 'Apagar a conta')}`;

  const render = (): void => {
    const { player } = social;
    // Com a sessão vencida, a mesma porta de entrada, já com o motivo.
    const inside = !!player && social.status !== 'signed-out';
    if (inside && !['friends', 'account', 'delete'].includes(screen)) screen = 'friends';
    if (!inside && !['signup', 'login', 'recover'].includes(screen)) screen = player ? 'login' : 'signup';
    q('h2').textContent = inside && !recovery ? 'Amigos' : 'Sua conta';
    const tabs: [Screen, string][] = recovery ? [] : inside ? [['friends', 'Amigos'], ['account', 'Conta']] : [['signup', 'Criar conta'], ['login', 'Entrar']];
    q('.tabs').innerHTML = tabs.map(([id, label]) => `<button type="button" role="tab" data-screen="${id}" aria-selected="${id === screen}">${label}</button>`).join('');
    q('.body').innerHTML = recovery
      ? `<p>Guarde este código em um lugar seguro. Ele é o único jeito de voltar se você esquecer a senha, e só aparece agora.</p><b class="code big">${recovery}</b><div class="row">${action('copy', 'Copiar', recovery)}${action('kept', 'Já guardei')}</div>`
      : (FORMS[screen] ?? (screen === 'friends' ? friendsBody(player!) : accountBody(player!)));
    if (player && !inside && !recovery) problem(STATUS['signed-out']);
  };

  const renderDot = (): void => {
    const dot = root.querySelector<HTMLElement>('[data-social] .dot');
    if (dot) dot.hidden = !social.treats.length && social.status !== 'signed-out';
  };

  /** Um pedido por vez, com o erro escrito para gente ler. */
  const attempt = async (job: () => Promise<void>): Promise<void> => {
    if (busy) return;
    busy = true;
    panel.setAttribute('aria-busy', 'true');
    problem();
    try {
      await job();
    } catch (error) {
      if (!(error instanceof ApiFailure)) console.error(error);
      if (panel.hidden) toast(messageOf(error));
      else problem(messageOf(error));
    } finally {
      busy = false;
      panel.removeAttribute('aria-busy');
    }
  };

  const loadFriends = (): Promise<void> =>
    attempt(async () => {
      list = await social.friends();
      if (screen === 'friends') renderKeepingForm();
    });

  /** Redesenha sem apagar o que está sendo digitado. */
  const renderKeepingForm = (): void => {
    const typed = [...panel.querySelectorAll('input')].map((i) => [i.name, i.value, i === document.activeElement] as const);
    render();
    for (const [name, value, focused] of typed) {
      const input = panel.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      if (!input) continue;
      input.value = value;
      if (focused) input.focus();
    }
  };

  const show = (next: Screen): void => {
    screen = next;
    removing = 0;
    problem();
    render();
    if (screen === 'friends' && social.player) void loadFriends();
  };

  const close = (): void => {
    panel.hidden = true;
    root.classList.remove('is-social');
  };
  const open = (): void => {
    onOpen();
    panel.hidden = false;
    root.classList.add('is-social');
    show(screen);
  };

  const renderBar = (): void => {
    bar.hidden = !visiting;
    root.classList.toggle('is-visiting', !!visiting);
    if (!visiting) return;
    bar.innerHTML = `<span class="badge">${visiting.level}</span><strong>${escapeHtml(visiting.name)}</strong><div class="row">${action('leave-treat', visiting.canTreat ? 'Deixar um agrado' : 'Agrado entregue', String(visiting.id), 1, !visiting.canTreat)}<button type="button" class="action secondary" data-action="go-home">Voltar para casa</button></div>`;
  };

  const ACTIONS: Record<string, (arg: string) => void> = {
    copy: (text) =>
      void navigator.clipboard?.writeText(text).then(
        () => toast('Copiado!'),
        () => toast('Não consegui copiar. Anote à mão.'),
      ),
    kept: () => {
      recovery = '';
      show('friends');
    },
    'open-treats': () =>
      void attempt(async () => {
        const { coins } = await social.openTreats();
        toast(`Que carinho! +${coins} moedas`);
        renderKeepingForm();
      }),
    'visit-friend': (id) =>
      void attempt(async () => {
        visiting = await social.visit(Number(id));
        close();
        renderBar();
      }),
    'ask-remove': (id) => {
      removing = Number(id);
      renderKeepingForm();
    },
    'keep-friend': () => {
      removing = 0;
      renderKeepingForm();
    },
    'remove-friend': (id) =>
      void attempt(async () => {
        list = await social.removeFriend(Number(id));
        removing = 0;
        renderKeepingForm();
      }),
    'leave-treat': (id) =>
      void attempt(async () => {
        const { coins, xp } = await social.leaveTreat(Number(id));
        if (visiting) visiting = { ...visiting, canTreat: false };
        renderBar();
        toast(`Vão adorar a surpresa! +${coins} moedas, +${xp} XP`);
      }),
    'go-home': () => {
      visiting = null;
      social.goHome();
      renderBar();
    },
    'log-out': () => void attempt(() => social.logOut()),
  };

  const FORM_JOBS: Record<string, (data: Record<string, string>) => Promise<void>> = {
    signup: async ({ name = '', password = '' }) => {
      ({ recovery } = await social.signUp(name, password));
      render();
    },
    login: ({ name = '', password = '' }) => social.logIn(name, password),
    recover: async ({ name = '', recovery: code = '', password = '' }) => {
      ({ recovery } = await social.recover(name, code, password));
      render();
    },
    delete: ({ password = '' }) => social.deleteAccount(password),
    friend: async ({ code = '' }) => {
      const before = list?.friends.length ?? 0;
      list = await social.addFriend(code);
      render();
      if (list.friends.length > before) toast('Amizade feita! Já dá para visitar.');
    },
  };

  const click = (event: Event): void => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    const { screen: next, action: name, arg = '' } = button.dataset;
    if ('leave' in button.dataset) close();
    if (next) show(next as Screen);
    if (name) ACTIONS[name]?.(arg);
  };
  panel.addEventListener('click', click);
  bar.addEventListener('click', click);
  panel.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v)]));
    void attempt(() => FORM_JOBS[form.dataset.form!]!(data));
  });
  // As teclas do jogo (R, espaço) não valem enquanto se digita.
  panel.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') close();
  });

  social.onChange(() => {
    renderDot();
    if (!panel.hidden && !recovery) renderKeepingForm();
  });
  renderDot();

  return { toggle: () => (panel.hidden ? open() : close()), close };
}
