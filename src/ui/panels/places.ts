import { PLACES, type PlaceId } from '../../config/village';
import { QUALITIES } from '../../config/fishing';
import { BAITS, REEL_NAMES, ROD_NAMES } from '../../data/baits';
import { UPGRADES, type UpgradeId } from '../../data/upgrades';
import { DISH_BONUS, dishOfDay, dishPrice } from '../../gameplay/restaurant';
import { activeBait } from '../../gameplay/shop';
import { upgradeLevel } from '../../gameplay/upgrades';
import { fishIcon } from '../fishIcon';
import { portrait } from '../portrait';
import { baitIcon } from '../thumbs/baits';
import { reelIcon, rodIcon } from '../thumbs/gear';
import { placeIcon } from '../thumbs/places';
import { action, buy, card, countdown, stock, type Panel, type PanelContext } from './common';

/** `male`: "o molinete", "a vara". */
function gear<Name extends string>(id: UpgradeId, male: boolean, names: readonly Name[], icon: (name: Name) => string) {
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
              ? `<small>Já foi ${male ? 'seu' : 'sua'}</small>`
              : i === owned + 1
                ? buy('upgrade', id, tier!.cost, tier!.minLevel, context)
                : `<small>Compre ${male ? 'o' : 'a'} anterior</small>`;
        return card({ art: icon(name), title: name, detail: i === 0 ? `${male ? 'O' : 'A'} que você ganhou no começo` : upgrade.effect, side, muted: i > owned + 1 });
      })
      .join('');
  };
}

const baits = (context: PanelContext): string =>
  BAITS.map((b) =>
    card({
      art: baitIcon(b.id),
      title: b.name,
      detail: `${b.effect}<br>Pacote com ${b.pack}, você tem ${context.save.baits[b.id] ?? 0}`,
      side: buy('bait', b.id, b.cost, b.minLevel, context),
      muted: context.level < b.minLevel,
    }),
  ).join('');

/** Iscas que o jogador já tem, para escolher antes de lançar. */
export function baitCards({ save }: PanelContext): string {
  const current = activeBait(save)?.id;
  const owned = BAITS.filter((b) => (save.baits[b.id] ?? 0) > 0)
    .map((b) =>
      card({
        art: baitIcon(b.id),
        title: `${b.name} (${save.baits[b.id]})`,
        detail: b.effect,
        side: b.id === current ? action('use-bait', 'Tirar', '') : action('use-bait', 'Usar', b.id),
      }),
    )
    .join('');
  return (
    owned +
    card({
      art: placeIcon('tackle'),
      title: 'Loja de Pesca',
      detail: 'Varas, molinetes e iscas com o Seu Nico.',
      side: action('visit', 'Visitar', 'tackle'),
    })
  );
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
  return header + (offers || card({ art: fishIcon(species.id, true), title: 'Você não tem esse peixe', detail: 'Pesque e volte antes do cardápio mudar.' }));
}

export function placePanel(id: PlaceId): Panel {
  const base = { id: `place:${id}`, label: PLACES[id].name, art: id === 'restaurant' ? portrait('bento') : placeIcon(id) };
  if (id === 'tackle') {
    return {
      ...base,
      tabs: [
        { id: 'rods', label: 'Varas', notice: () => 'Uma vara melhor deixa a barra verde maior.', render: gear('rod', false, ROD_NAMES, rodIcon) },
        { id: 'reels', label: 'Molinetes', notice: () => 'Um molinete melhor enche a captura mais rápido.', render: gear('reel', true, REEL_NAMES, reelIcon) },
        { id: 'baits', label: 'Iscas', notice: () => 'Cada lançamento gasta uma isca.', render: baits },
      ],
    };
  }
  if (id === 'restaurant') {
    return { ...base, tabs: [{ id: 'dish', label: '', notice: () => 'Cozinha do Chef Bento.', render: restaurant }] };
  }
  return {
    ...base,
    tabs: [{ id: 'home', label: '', notice: () => 'Uma casa da vila.', render: () => card({ art: placeIcon(id), title: PLACES[id].name, detail: 'Cheiro de café vindo lá de dentro.' }) }],
  };
}
