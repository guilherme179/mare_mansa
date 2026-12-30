/**
 * Joga sozinho com as regras reais e mede quanto o conteúdo dura.
 * Uso: node scripts/simulate.mjs [dias] [perfil: 1, 2 ou 3]. Um perfil por processo permite rodar os três ao mesmo tempo.
 * O jogador simulado não erra nem passeia: uma pessoa leva mais tempo.
 */
import { createServer } from 'vite';

const DAYS = Number(process.argv[2] ?? 60);
const CAST_SECONDS = 20;
const CATCH_CHANCE = 0.8;
const PROFILES = [
  { name: '2x 5 min por dia', sessions: 2, minutes: 5 },
  { name: '3x 10 min por dia', sessions: 3, minutes: 10 },
  { name: '2x 45 min por dia', sessions: 2, minutes: 45 },
];

const only = Number(process.argv[3]);
if (only) PROFILES.splice(0, PROFILES.length, ...PROFILES.slice(only - 1, only));

const vite = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = async (...names) => Object.assign({}, ...(await Promise.all(names.map((n) => vite.ssrLoadModule(`/src/${n}.ts`)))));
const g = await load(
  'config/areas', 'config/buildingLevels', 'config/game', 'config/garden', 'config/seas', 'core/random',
  'data/buildings', 'data/crops', 'data/decorations', 'data/dishes', 'data/fish', 'data/residents', 'data/festivals', 'data/levels', 'data/upgrades',
  'gameplay/apiary', 'gameplay/areas', 'gameplay/calendar', 'gameplay/catch', 'gameplay/construction', 'gameplay/decorating', 'gameplay/expedition', 'gameplay/festivals', 'gameplay/friendship', 'gameplay/garden', 'gameplay/goals', 'gameplay/income', 'gameplay/items',
  'gameplay/kitchen', 'gameplay/line', 'gameplay/market', 'gameplay/orders', 'gameplay/pantry', 'gameplay/production', 'gameplay/progression', 'gameplay/renovation', 'gameplay/restaurant', 'gameplay/roads', 'gameplay/seas', 'gameplay/upgrades',
);
const level = (s) => g.levelFromXp(s.player.totalXp).level;

/** De onde vêm XP e moedas. */
const sources = {};
function track(name, before, after) {
  const entry = (sources[name] ??= { xp: 0, moedas: 0 });
  entry.xp += after.player.totalXp - before.player.totalXp;
  entry.moedas += Math.max(0, after.player.coins - before.player.coins);
  return after;
}

/** Enfeites que não couberam na vila de então. */
const noRoom = new Set();

/** Tudo o que não é pescar: recolher, vender, produzir, comprar. */
function manage(save, now, minutesLeft, random) {
  let s = save;
  for (const b of s.buildings) {
    s = track('renda', s, g.collectIncome(s, b.lotId, now).save);
    s = g.collectHoney(s, b.lotId, now).save;
    if (b.job) s = track('produção', s, g.collectJob(s, b.lotId, now).save);
  }
  s = track('horta', s, g.harvest(s, now).save);
  s = track('cozinha', s, g.serve(s, now).save);
  s = g.ensureFestival(g.ensureOrders(s, now), now);
  for (const [id, entry] of Object.entries(s.festivals)) entry.lines.forEach((_, i) => (s = track('festas', s, g.contribute(s, id, i, now).save)));
  if (!g.isStorageFull(s, now)) s = track('expedição', s, g.collectExpedition(s, now).save);
  for (const { id } of g.RESIDENTS) {
    s = track('amizade', s, g.chat(s, id, now).save);
    // Sem saber os gostos: dá o que tem de mais agradável e barato.
    const value = (o) => ({ loved: 0, liked: 1, plain: 2 })[o.taste] * 1000 + (g.unitPrice(o.key) || g.pantryItem(o.key)?.price || 0);
    const [best] = g.canGift(s, id, now) ? g.giftOptions(s, id).sort((a, b) => value(a) - value(b)) : [];
    if (best) s = track('amizade', s, g.giveGift(s, id, best.key, now).save);
  }
  for (const order of [...s.orders]) {
    if (g.canDeliver(s, order, now)) s = track('encomendas', s, g.deliverOrder(s, order.id, now).save);
    // Troca de vez em quando o pedido que não consegue atender.
    else if (random() < 0.05) s = g.dismissOrder(s, order.id, now);
  }
  // Cozinha o prato mais valioso possível em cada fogão.
  for (const dish of [...g.DISHES].reverse()) while (true) {
    const next = g.cook(s, dish.id, now);
    if (next === s) break;
    s = next;
  }
  for (const id of ['smokehouse', 'fishmonger']) {
    const lot = s.buildings.find((b) => b.buildingId === id)?.lotId;
    const best = Object.keys(s.inventory).filter((k) => g.parseItem(k)?.form === 'fresco').sort((a, b) => g.unitPrice(b) - g.unitPrice(a))[0];
    if (lot && best) s = g.startJob(s, lot, best, Math.min(g.batchSize(s.buildings.find((b) => b.lotId === lot), now), s.inventory[best]), now);
  }
  /** Guarda para a festa o que ela ainda pede. */
  const reserved = {};
  const party = s.festivals[g.festivalNow(now)?.festival.id];
  party?.lines.forEach((l, i) => party.done[i] || (reserved[l.speciesId] = l.quantity));
  const spare = (key, n, keep) => Math.max(0, n - Math.max(keep, reserved[key.split(':')[0]] ?? 0));
  for (const [key, n] of Object.entries(s.inventory)) s = track('restaurante', s, g.sellToRestaurant(s, key, spare(key, n, 0), now).save);
  if (g.stockCount(s) > g.storageCapacity(s, now) / 2) {
    for (const [key, n] of Object.entries(s.inventory)) s = track('venda de peixe', s, g.sellItem(s, key, spare(key, n, 3)).save);
  }
  // Guarda um pouco de cada para os pedidos e vende o resto.
  for (const [id, n] of Object.entries(s.pantry)) {
    const keep = g.DISHES.some((d) => d.id === id) ? 1 : 12;
    s = track('venda da despensa', s, g.sellFromPantry(s, id, spare(id, n, keep)).save);
  }
  // Perto de sair, planta o que demora; no meio da visita, o que é rápido.
  const crops = g.CROPS.filter((c) => c.minLevel <= level(s));
  const wanted = crops.filter((c) => (minutesLeft > 3 ? c.growSeconds <= 900 : true)).sort((a, b) => g.inPantry(s, a.id) - g.inPantry(s, b.id));
  for (const crop of wanted) s = g.plant(s, crop.id, Math.ceil(s.garden.length / wanted.length), now).save;
  for (let i = 0; i < 3; i++) for (const goal of g.activeGoals(s)) s = track('metas', s, g.claimGoal(s, goal.id, now).save);
  for (const a of g.AREAS) s = g.clearArea(s, a.id, now).save;
  for (const b of [...g.BUILDINGS].sort((x, y) => x.cost - y.cost)) {
    const [lot] = g.freeLots(s, now);
    if (lot) s = g.build(s, b.id, lot.id, now, [lot.id]).save;
  }
  s = g.buyStove(g.buyPlot(s), now);
  for (const { id } of g.SEAS) s = g.buyChart(s, id).save;
  // Vai ao mar mais longe, mas passa em cada um que ainda tem peixe por descobrir.
  const seas = g.openSeas(s);
  const undiscovered = seas.filter((sea) => g.speciesIn(sea.id, level(s)).some((f) => !(f.id in s.discovered) && f.rarity !== 'épico' && f.rarity !== 'lendário'));
  s = g.chooseSea(s, (undiscovered[0] ?? seas[Math.floor(random() * seas.length)]).id);
  // Sempre a reforma mais barata, mas quem já pode abrir uma área junta dinheiro para ela.
  const saving = g.AREAS.some((a) => g.areaRefusal(s, a.id) === 'coins');
  const cost = (b) => g.nextRenovation(b)?.cost ?? Infinity;
  if (!saving) s = g.improveRoads(s, now).save;
  if (!saving) for (const b of [...s.buildings].sort((x, y) => cost(x) - cost(y))) s = g.renovate(s, b.lotId, now);
  for (const u of g.UPGRADES) s = g.buyUpgrade(s, u.id);
  for (const d of g.SHOP_DECORATIONS) {
    // Procurar lugar é caro: só com dinheiro na mão, e de novo só quando a vila mudar.
    const tried = `${d.id} ${s.decorations.length} ${g.openAreas(s, now).length}`;
    if (s.decorations.some((p) => p.id === d.id) || g.buyRefusal(s, d.id, now) || noRoom.has(tried)) continue;
    const before = s;
    s = g.placeDecoration(s, d.id, g.nearestSpot(s.decorations, d.id, { u: 0, v: -14, rotation: 0 }, g.openAreas(s, now)), now).save;
    if (s === before) noRoom.add(tried);
  }
  if (!s.expedition) s = g.startExpedition(s, minutesLeft < 5 ? 'longa' : 'media', now);
  return s;
}

const MILESTONES = {
  'nível 10': (s) => level(s) >= 10,
  'nível 15': (s) => level(s) >= 15,
  'nível máximo': (s) => level(s) >= g.LEVEL_THRESHOLDS.length,
  '1ª área': (s, now) => g.openAreas(s, now).length >= 1,
  '2ª área': (s, now) => g.openAreas(s, now).length >= 2,
  '3ª área': (s, now) => g.openAreas(s, now).length >= 3,
  cascalho: (s, now) => g.roadLevel(s, now) >= 2,
  paralelepípedo: (s, now) => g.roadLevel(s, now) >= 3,
  calçadão: (s, now) => g.roadLevel(s, now) >= 4,
  '7 corações': (s) => g.totalHearts(s) >= 7,
  '20 corações': (s) => g.totalHearts(s) >= 20,
  'todos os corações': (s) => g.totalHearts(s) >= 35,
  prédios: (s) => s.buildings.length === g.BUILDINGS.length,
  'horta e fogões': (s) => !g.nextPlot(s) && !g.nextStove(s),
  melhorias: (s) => g.UPGRADES.every((u) => g.upgradeLevel(s, u.id) === u.tiers.length),
  enfeites: (s) => s.decorations.length === g.SHOP_DECORATIONS.length,
  recife: (s) => g.isSeaOpen(s, 'recife'),
  'águas profundas': (s) => g.isSeaOpen(s, 'aguas-profundas'),
  'mar aberto': (s) => g.isSeaOpen(s, 'mar-aberto'),
  'Ilha do Sossego': (s) => g.isSeaOpen(s, 'ilha-tropical'),
  '1ª festa completa': (s) => Object.values(s.festivals).some((f) => f.gifts),
  '20 espécies': (s) => Object.keys(s.discovered).length >= 20,
  'álbum completo': (s) => Object.keys(s.discovered).length === g.FISH.length,
  'todas as reformas': (s, now) => g.renovationCount(s, now) === g.BUILDINGS.length * (g.MAX_BUILDING_LEVEL - 1),
  metas: (s) => !g.activeGoals(s).length,
};

function play({ sessions, minutes }, seed) {
  const random = g.createRandom(seed);
  let s = { ...structuredClone(g.INITIAL_SAVE), tutorial: 'done', seed };
  const reached = {};
  let hours = 0;
  for (let day = 1; day <= DAYS; day++) {
    for (let k = 0; k < sessions; k++) {
      // Visitas espalhadas entre 8h e 22h.
      const start = Date.UTC(2027, 0, day, 8) + (k * 14 * 3_600_000) / Math.max(1, sessions - 1);
      const end = start + minutes * 60_000;
      for (let now = start; now < end; now += CAST_SECONDS * 1000) {
        s = manage(s, now, (end - now) / 60_000, random);
        if (!g.isStorageFull(s, now) && random() < CATCH_CHANCE) {
          const q = random();
          const cast = g.throwLine(s, now);
          s = track('pesca', s, g.land(cast, q < 0.35 ? 'normal' : q < 0.7 ? 'boa' : 'excelente', now + CAST_SECONDS * 1000).save);
        }
        hours += CAST_SECONDS / 3600;
        for (const [name, done] of Object.entries(MILESTONES)) if (!reached[name] && done(s, now)) reached[name] = `dia ${day} (${hours.toFixed(1)} h)`;
      }
    }
  }
  return { ...reached, [`nível no dia ${DAYS}`]: level(s), [`moedas no dia ${DAYS}`]: s.player.coins, pratos: s.stats.cooked, encomendas: s.stats.orders, espécies: Object.keys(s.discovered).length, festas: Object.values(s.festivals).reduce((n, f) => n + f.gifts, 0) };
}

const results = {};
const daily = {};
for (const profile of PROFILES) {
  for (const key of Object.keys(sources)) delete sources[key];
  noRoom.clear();
  results[profile.name] = play(profile, 1);
  for (const [name, { xp, moedas }] of Object.entries(sources)) (daily[name] ??= {})[profile.name] = `${Math.round(xp / DAYS)} XP, ${Math.round(moedas / DAYS)} moedas`;
}
console.table(results);
console.log('Média por dia, por atividade');
console.table(daily);
await vite.close();
