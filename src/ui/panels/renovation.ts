import { workMs } from '../../gameplay/friendship';
import type { PlacedBuilding, SaveData } from '../../../shared/save';
import { BATCH_SIZES, COOK_TIME, ORDER_SLOTS, RARE_BOOST, RENOVATION_SECONDS, TRIP_CATCHES, TRIP_TIME, WAREHOUSE_CAPACITY } from '../../config/buildingLevels';
import { BUILDINGS, type BuildingId } from '../../data/buildings';
import { honeyRule } from '../../gameplay/apiary';
import { atLevel, canRenovate, isRenovating, levelOf, nextRenovation } from '../../gameplay/renovation';
import { incomeRule } from '../../gameplay/income';
import { buildingIcon, SITE_ICON } from '../buildingIcon';
import { formatDuration } from '../format';
import { ICONS, STAR } from '../icons';
import { action, card, coins, countdown, locked, type PanelContext } from './common';

/** O que muda na aparência ao chegar ao nível 2, 3 e 4. */
const LOOKS: Record<BuildingId, readonly [string, string, string]> = {
  market: ['Ganha toldo e bandeirinhas', 'Ganha mais duas bancas e lanternas', 'Ganha um salão no alto e um peixe de ouro'],
  warehouse: ['Ganha sótão com guincho', 'Ganha silo de sal e janelas', 'Ganha outro andar e um cata-vento'],
  kitchen: ['Ganha mesinha com guarda-sol', 'Ganha salão com flores e outro forno', 'Ganha uma panela gigante no telhado'],
  fishmonger: ['Ganha banca de gelo e placa grande', 'Ganha outro andar com flores', 'Ganha um salmão gigante de coroa'],
  smokehouse: ['Ganha outra chaminé e mais um varal', 'Ganha uma câmara de madeira', 'Ganha forno de tijolo e um peixe de ouro'],
  cottage: ['Ganha varanda e canteiro florido', 'Ganha outro andar', 'Ganha uma primavera na parede e um cata-vento'],
  oysters: ['Ganha passarela e um tanque alto', 'Ganha uma casinha sobre estacas', 'Ganha uma concha gigante com pérola'],
  inn: ['Ganha venezianas, flores e lanternas', 'Ganha um torreão', 'Ganha mais um andar e letreiro de lua'],
  kiosk: ['Ganha balcão maior e pranchas de surfe', 'Ganha um deque no alto com guarda-sol', 'Ganha um coco gigante no telhado'],
  shipyard: ['Ganha um guindaste de madeira', 'Ganha outro andar com velas', 'Ganha um mastro alto com gávea'],
  apiary: ['Ganha mais colmeias e flores', 'Ganha uma casa de mel', 'Ganha uma abelha gigante no telhado'],
  observatory: ['Ganha varanda e lanternas', 'Ganha mais um andar', 'Ganha cúpula dourada e telescópio maior'],
};

/** O que a construção entrega em um nível, em poucas palavras. */
export function benefit(save: SaveData, id: BuildingId, level: number): string {
  if (id === 'market') return `${atLevel(ORDER_SLOTS, level)} encomendas por vez`;
  if (id === 'warehouse') return `${atLevel(WAREHOUSE_CAPACITY, level)} lugares no estoque`;
  if (id === 'kitchen') return level > 1 ? `Pratos ${Math.round((1 - atLevel(COOK_TIME, level)) * 100)}% mais rápidos` : 'Pratos no tempo normal';
  if (id === 'fishmonger' || id === 'smokehouse') return `Até ${atLevel(BATCH_SIZES, level)} peixes de uma vez`;
  if (id === 'shipyard') return `Barco com ${Math.round((atLevel(TRIP_CATCHES, level) - 1) * 100)}% mais carga e viagens ${Math.round((1 - atLevel(TRIP_TIME, level)) * 100)}% mais curtas`;
  if (id === 'observatory') return `Peixes raros ${Math.round((atLevel(RARE_BOOST, level) - 1) * 100)}% mais fáceis de achar`;
  if (id === 'apiary') {
    const { perHour, hoursCap } = honeyRule(level);
    return `${perHour.toLocaleString('pt-BR')} ${perHour === 1 ? 'pote' : 'potes'} de mel por hora, até ${Math.floor(perHour * hoursCap)}`;
  }
  const rule = incomeRule(save, id, level)!;
  return `${rule.perHour} moedas por hora, cofre de ${rule.hoursCap} horas`;
}

export function renovationCards(placed: PlacedBuilding, { save, level, now }: PanelContext): string {
  const id = placed.buildingId as BuildingId;
  const name = BUILDINGS.find((b) => b.id === id)!.name;
  const current = levelOf(placed, now);
  const today = card({ art: buildingIcon(id), title: `${name} nível ${current}`, detail: benefit(save, id, current) });
  if (isRenovating(placed, now)) {
    const total = RENOVATION_SECONDS[current - 1]! * 1000;
    return (
      today +
      card({
        art: SITE_ICON,
        title: `Reforma para o nível ${current + 1}`,
        detail: `${benefit(save, id, current + 1)}. Pode usar enquanto isso.`,
        side: countdown(placed.upgradedAt!, now),
        progress: 1 - (placed.upgradedAt! - now) / total,
      })
    );
  }
  const next = nextRenovation(placed);
  if (!next) return today + card({ art: STAR, title: 'No capricho', detail: 'Esta construção chegou ao nível máximo.' });
  const early = level < next.minLevel;
  const short = early ? 0 : Math.max(0, next.cost - save.player.coins);
  return (
    today +
    card({
      art: SITE_ICON,
      title: `Reformar para o nível ${next.level}`,
      detail: `${benefit(save, id, next.level)}<br>${LOOKS[id][next.level - 2]}<span class="facts"><b>${coins(next.cost)}</b><b>${ICONS.clock}${formatDuration(workMs(save, next.seconds))}<span class="sr"> de reforma</span></b></span>${
        short ? `<b class="missing">Faltam ${short.toLocaleString('pt-BR')} moedas</b>` : ''
      }`,
      side: early ? locked(next.minLevel) : action('renovate', 'Reformar', placed.lotId, 1, !canRenovate(save, placed, now)),
      muted: early,
    })
  );
}
