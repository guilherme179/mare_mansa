import { PLACES, type PlaceId } from '../../config/village';
import { QUALITIES } from '../../config/fishing';
import { BAITS, REEL_NAMES, ROD_NAMES } from '../../data/baits';
import { UPGRADES, type UpgradeId } from '../../data/upgrades';
import { DISH_BONUS, dishOfDay, dishPrice } from '../../gameplay/restaurant';
import { activeBait } from '../../gameplay/shop';
import { upgradeLevel } from '../../gameplay/upgrades';
import { fishIcon } from '../fishIcon';
import { action, card, countdown, stock, type Panel, type PanelContext } from './common';

const price = (name: string, id: string, cost: number, minLevel: number, { save, level }: PanelContext): string =>
  level < minLevel ? `<small>Nível ${minLevel}</small>` : action(name, `${cost} moedas`, id, 1, save.player.coins < cost);

function gear(id: UpgradeId, names: readonly string[]) {
  return (context: PanelContext): string => {
    const upgrade = UPGRADES.find((u) => u.id === id)!;
    const owned = upgradeLevel(context.save, id);
    return names
      .map((name, i) => {
        const tier = upgrade.tiers[i - 1];
        const side =
          i === owned
            ? '<small>Em uso ✓</small>'
            : i < owned
              ? '<small>Já foi sua</small>'
              : i === owned + 1
                ? price('upgrade', id, tier!.cost, tier!.minLevel, context)
                : '<small>Compre a anterior</small>';
        return card({ title: name, detail: i === 0 ? 'A que você ganhou no começo' : upgrade.effect, side, muted: i > owned + 1 });
      })
      .join('');
  };
}

const baits = (context: PanelContext): string =>
  BAITS.map((b) =>
    card({
      title: b.name,
      detail: `${b.effect}<br>Pacote com ${b.pack}, você tem ${context.save.baits[b.id] ?? 0}`,
      side: price('bait', b.id, b.cost, b.minLevel, context),
      muted: context.level < b.minLevel,
    }),
  ).join('');

/** Iscas que o jogador já tem, para escolher antes de lançar. */
export function baitCards({ save }: PanelContext): string {
  const current = activeBait(save)?.id;
  const owned = BAITS.filter((b) => (save.baits[b.id] ?? 0) > 0)
    .map((b) =>
      card({
        title: `${b.name} (${save.baits[b.id]})`,
        detail: b.effect,
        side: b.id === current ? action('use-bait', 'Tirar', '') : action('use-bait', 'Usar', b.id),
      }),
    )
    .join('');
  return owned + card({ title: 'Loja de Pesca', detail: 'Varas, molinetes e iscas com o Seu Nico.', side: action('visit', 'Visitar', 'tackle') });
}

function restaurant({ save, now }: PanelContext): string {
  const { species, changesAt } = dishOfDay(save, now);
  const header = card({
    art: fishIcon(species.id),
    title: `Peixe do dia: ${species.name}`,
    detail: `O Bento paga ${DISH_BONUS === 2 ? 'o dobro' : 'mais'}. O cardápio muda em`,
    side: countdown(changesAt, now),
  });
  const offers = stock(save)
    .filter((i) => i.form === 'fresco' && i.species.id === species.id)
    .map((i) =>
      card({
        art: fishIcon(i.species.id),
        title: `${i.species.name} ×${i.quantity}`,
        detail: `Qualidade ${QUALITIES[i.quality].label.toLowerCase()}, ${dishPrice(i.key)} moedas cada`,
        side: action('dish', 'Vender 1', i.key) + action('dish', `Tudo (${dishPrice(i.key) * i.quantity})`, i.key, i.quantity),
      }),
    )
    .join('');
  return header + (offers || card({ title: 'Você não tem esse peixe', detail: 'Pesque e volte antes do cardápio mudar.' }));
}

export function placePanel(id: PlaceId): Panel {
  const base = { id: `place:${id}`, label: PLACES[id].name };
  if (id === 'tackle') {
    return {
      ...base,
      tabs: [
        { id: 'rods', label: 'Varas', notice: () => 'Uma vara melhor deixa a barra verde maior.', render: gear('rod', ROD_NAMES) },
        { id: 'reels', label: 'Molinetes', notice: () => 'Um molinete melhor enche a captura mais rápido.', render: gear('reel', REEL_NAMES) },
        { id: 'baits', label: 'Iscas', notice: () => 'Cada lançamento gasta uma isca.', render: baits },
      ],
    };
  }
  if (id === 'restaurant') {
    return { ...base, tabs: [{ id: 'dish', label: '', notice: () => 'Cozinha do Chef Bento.', render: restaurant }] };
  }
  return {
    ...base,
    tabs: [{ id: 'home', label: '', notice: () => 'Uma casa da vila.', render: () => card({ title: PLACES[id].name, detail: 'Cheiro de café vindo lá de dentro.' }) }],
  };
}
