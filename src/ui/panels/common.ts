import type { SaveData } from '../../../shared/save';
import { parseItem } from '../../gameplay/items';
import { formatDuration } from '../format';
import { COIN, ICONS, STAR } from '../icons';

export interface PanelContext {
  save: SaveData;
  level: number;
  now: number;
  /** Mar tocado na carta náutica, se não for aquele onde se pesca. */
  sea?: string;
}

/** Só interpola dados do jogo: chaves do save passam por `parseItem` ou pelos catálogos. */
export interface Tab {
  id: string;
  label: string;
  notice(context: PanelContext): string;
  render(context: PanelContext): string;
}

export interface Panel {
  id: string;
  label: string;
  /** Desenho ao lado do título. */
  art: string;
  tabs: readonly Tab[];
  initialTab?(context: PanelContext): string;
  /** Quantas coisas pedem atenção; aparece no botão da barra. */
  badge?(context: PanelContext): number;
}

export interface ToolbarPanel extends Panel {
  id: 'build' | 'inventory' | 'garden' | 'market' | 'fishing' | 'goals';
}

export interface CardOptions {
  title: string;
  detail?: string;
  side?: string;
  art?: string;
  /** 0 a 1: barra de progresso. */
  progress?: number;
  muted?: boolean;
  /** Vitrine: três por linha, com o desenho grande. */
  tile?: boolean;
  /** Quantidade, em um selo sobre o desenho. */
  count?: number;
}

export const card = ({ title, detail = '', side = '', art = '', progress, muted, tile, count }: CardOptions): string =>
  `<li class="card${tile ? ' tile' : ''}${muted ? ' muted' : ''}">${art ? `<figure>${art}${count === undefined ? '' : `<b class="count">×${count.toLocaleString('pt-BR')}</b>`}</figure>` : ''}<div><strong>${title}</strong><span>${detail}</span>${
    progress === undefined ? '' : `<span class="progress"><i style="width:${Math.round(progress * 100)}%"></i></span>`
  }</div><em>${side}</em></li>`;

export const action = (name: string, label: string, arg = '', quantity = 1, disabled = false): string =>
  `<button type="button" class="action" data-action="${name}" data-arg="${arg}" data-quantity="${quantity}"${disabled ? ' disabled' : ''}>${label}</button>`;

/** Preço com a moeda; o leitor de tela ouve a palavra. */
export const coins = (amount: number): string => `${COIN}${amount.toLocaleString('pt-BR')}<span class="sr"> moedas</span>`;

/** Pagamento ou prêmio, com ícones. */
export const reward = (label: string, money: number, xp: number): string =>
  `<span class="facts"><span>${label}</span><b>${coins(money)}</b><b>${STAR}${xp} XP</b></span>`;

export const locked = (minLevel: number): string => `<small class="lock">${ICONS.lock}Nível ${minLevel}</small>`;

/** Botão de compra: mostra o preço, ou o nível que falta. */
export const buy = (name: string, id: string, cost: number, minLevel: number, { save, level }: PanelContext): string =>
  level < minLevel ? locked(minLevel) : action(name, coins(cost), id, 1, save.player.coins < cost);

/** Contagem regressiva atualizada pela HUD sem recriar o painel. */
export const countdown = (until: number, now: number): string => `<b data-until="${until}">${formatDuration(until - now)}</b>`;

export const stock = (save: SaveData) =>
  Object.entries(save.inventory).flatMap(([key, quantity]) => {
    const item = parseItem(key);
    return item && quantity > 0 ? [{ key, quantity, ...item }] : [];
  });
