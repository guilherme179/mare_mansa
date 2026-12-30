/**
 * Teste de fumaça em navegador real (Edge instalado; use SMOKE_BROWSER=chrome para Chrome).
 * Sobe o Vite, exercita câmera, água e HUD, e grava capturas em test-artifacts/.
 * SMOKE_PART=1 (vila real), 2 (vila de teste) ou 3 (festas e mares) ou 4 (contas e visitas) roda só uma parte. Não rode duas ao mesmo tempo: disputam a GPU e a pesca falha.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

// As contas do teste ficam em um banco que some no final.
process.env.MARE_DB = 'memoria';
const OUT = 'test-artifacts';
await mkdir(OUT, { recursive: true });
const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  channel: process.env.SMOKE_BROWSER ?? 'msedge',
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
  // Sem isto o navegador do teste esconde as barras de rolagem e um vazamento passa despercebido.
  ignoreDefaultArgs: ['--hide-scrollbars'],
});

let failed = false;
const only = process.env.SMOKE_PART;
let part = '1';
const step = async (name, run) => {
  if (only && only !== part) return;
  const start = Date.now();
  const took = () => `[${((Date.now() - start) / 1000).toFixed(1)}s]`;
  try {
    const detail = await run();
    console.log(`OK    ${took()} ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    failed = true;
    console.log(`FALHA ${took()} ${name}: ${error.message}`);
    const page = browser.contexts()[0]?.pages()[0];
    await page?.screenshot({ path: `${OUT}/falha-${part}.png`, timeout: 5000 }).catch(() => {});
  }
};

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const problems = [];
  // O antivírus Kaspersky injeta um script em toda página; a falha dele não é do jogo.
  const outside = (address) => address.includes('kaspersky-labs.com');
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !outside(m.location().url) && problems.push(`${m.type()}: ${m.text()} ${m.location().url}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => !outside(r.url()) && problems.push(`requestfailed: ${r.url()}`));

  const camera = () => page.evaluate(() => window.__mare.renderer.controls.state);
  const settle = () => page.waitForTimeout(700);
  const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` });

  await page.goto(url);
  // A segunda metade também parte de um save real já criado.
  if (only && only !== '1') await page.waitForFunction(() => window.__mare?.renderer.stats.frames > 5, null, { timeout: 60_000 });

  await step('cena carrega', async () => {
    await page.waitForFunction(() => window.__mare?.renderer.stats.frames > 10, null, { timeout: 60_000 });
    await settle();
    await shot('01-vila');
    const info = await page.evaluate(() => {
      const gl = document.getElementById('scene').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?', ...window.__mare.renderer.stats };
    });
    return `${info.drawCalls} draw calls, ${info.triangles} triângulos, GPU: ${info.gpu}`;
  });

  const guideText = () => page.locator('.guide p').textContent();
  const target = () => page.evaluate(() => document.querySelector('.guide-target')?.textContent.trim() ?? null);

  await step('Seu Nico recebe quem chega', async () => {
    assert.match(await guideText(), /Eu sou o Nico/);
    await page.getByRole('button', { name: 'Vamos lá!' }).click();
    assert.match(await guideText(), /boia afundar/);
    assert.match(await target(), /^Pescar/);
  });

  await step('quadros por segundo', async () => {
    const count = () => page.evaluate(() => window.__mare.renderer.stats.frames);
    const before = await count();
    await page.waitForTimeout(3000);
    return `~${Math.round(((await count()) - before) / 3)} fps (headless)`;
  });

  await step('água se move', async () => {
    const clip = { x: 1150, y: 700, width: 200, height: 120 };
    const a = await page.screenshot({ clip });
    await page.waitForTimeout(900);
    assert.ok(!a.equals(await page.screenshot({ clip })), 'capturas idênticas');
  });

  await step('zoom pela roda', async () => {
    const before = await camera();
    await page.mouse.move(520, 380);
    await page.mouse.wheel(0, -700);
    await settle();
    const after = await camera();
    assert.ok(after.zoom > before.zoom);
    await shot('02-zoom');
    return `${before.zoom.toFixed(2)} → ${after.zoom.toFixed(2)}`;
  });

  await step('arrastar move a câmera', async () => {
    const before = await camera();
    await page.mouse.move(700, 450);
    await page.mouse.down();
    await page.mouse.move(850, 500, { steps: 8 });
    await page.mouse.up();
    const after = await camera();
    assert.ok(after.u < before.u && after.v < before.v, JSON.stringify({ before, after }));
  });

  await step('movimento e zoom são limitados', async () => {
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(100, 100);
      await page.mouse.down();
      await page.mouse.move(1300, 800, { steps: 4 });
      await page.mouse.up();
    }
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 900);
    const state = await camera();
    assert.ok(state.u >= -48 && state.v >= -48 && state.zoom >= 0.36, JSON.stringify(state));
    await settle();
    await shot('03-limite');
  });

  await step('botão centralizar', async () => {
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    const state = await camera();
    assert.equal(state.u, 1);
    assert.equal(state.zoom, 0.76);
  });

  await step('teclado move e R centraliza', async () => {
    await page.locator('#scene').click({ position: { x: 700, y: 450 } });
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyD');
    assert.ok((await camera()).u > 1);
    await page.keyboard.press('KeyR');
    assert.equal((await camera()).u, 1);
  });

  await step('HUD e painéis', async () => {
    assert.equal(await page.locator('h1').textContent(), 'Maré Mansa');
    assert.equal(await page.locator('[data-coins]').textContent(), '250');
    for (const name of ['Construções', 'Inventário', 'Mercado', 'Pescar', 'Metas']) {
      await page.locator('.toolbar').getByRole('button', { name: new RegExp(`^${name}`) }).click();
      assert.equal(await page.locator('#drawer h2').textContent(), name);
      if (name === 'Construções') {
        await settle();
        await shot('04-painel');
      }
    }
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#drawer').isHidden());
  });

  const fishingState = () => page.evaluate(() => window.__mare.fishing.state);
  // O número sobe aos poucos: espera chegar ao saldo real.
  const coins = async () => {
    await page.waitForFunction(
      () => Number(document.querySelector('[data-coins]').textContent.replace(/\D/g, '')) === window.__mare.store.get().player.coins,
      null,
      { timeout: 5000 },
    );
    return page.evaluate(() => window.__mare.store.get().player.coins);
  };

  // Escolhe o lugar na carta e espera a vara chegar à mão, com viagem e tudo.
  const goFishing = async () => {
    await page.locator('#drawer [data-action="cast"]').click();
    await page.waitForFunction(() => window.__mare.fishing.state?.phase === 'aiming', null, { timeout: 15_000 });
  };
  // Segura para dar força e solta: a linha sai.
  const throwLine = async () => {
    await page.locator('.fishing .power').waitFor();
    await page.keyboard.down('Space');
    await page.waitForTimeout(500);
    await page.keyboard.up('Space');
    await page.waitForFunction(() => !['travel', 'aiming'].includes(window.__mare.fishing.state?.phase), null, { timeout: 5000 });
  };

  await step('pesca ativa de ponta a ponta', async () => {
    await page.getByRole('button', { name: /^Pescar/ }).click();
    assert.equal(await target(), 'Pescar aqui');
    await goFishing();
    await shot('06-pesca-mira');
    await throwLine();
    assert.ok(await page.locator('.guide').isHidden(), 'guia por cima da pesca');
    let held = false;
    const shots = new Set();
    const deadline = Date.now() + 90_000;
    let state = await fishingState();
    while (state.phase !== 'caught' && state.phase !== 'escaped' && Date.now() < deadline) {
      const want =
        state.phase === 'bite' ||
        (state.phase === 'reeling' && state.fishPos > state.barPos + state.barSize / 2 + state.barSpeed * 0.25);
      if (want !== held) {
        await page.keyboard[want ? 'down' : 'up']('Space');
        held = want;
      }
      if (!shots.has(state.phase) && (state.phase === 'waiting' || (state.phase === 'reeling' && state.elapsed > 1))) {
        shots.add(state.phase);
        await shot(`06-pesca-${state.phase}`);
      }
      await page.waitForTimeout(30);
      state = await fishingState();
    }
    if (held) await page.keyboard.up('Space');
    assert.equal(state.phase, 'caught', state.reason);
    await page.waitForTimeout(900);
    assert.ok(await page.locator('.catch-card .catch-art').isVisible());
    await shot('07-captura');
    await page.setViewportSize({ width: 390, height: 844 });
    await settle();
    await shot('07-captura-celular');
    const box = await page.locator('.fishing').boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, 'cartão sai da tela');
    await page.setViewportSize({ width: 1440, height: 900 });
    const text = await page.locator('.fishing .status').textContent();
    await page.getByRole('button', { name: 'Guardar a vara' }).click();
    assert.match(await guideText(), /venda/);
    assert.match(await target(), /^Mercado/);
    return text;
  });

  await step('vender no mercado rende moedas', async () => {
    const before = await coins();
    await page.getByRole('button', { name: /^Mercado/ }).click();
    await shot('08-mercado');
    assert.match(await target(), /^Tudo/);
    await page.getByRole('button', { name: /^Tudo/ }).first().click();
    assert.ok((await page.locator('.flying-coin').count()) >= 3, 'moedas não voaram');
    await page.waitForTimeout(350);
    await shot('08-moedas');
    const after = await coins();
    assert.ok(after > before);
    await page.waitForFunction(() => !document.querySelector('.flying-coin'));
    return `${before} → ${after}`;
  });

  await step('expedição leva o barco e sobrevive à recarga', async () => {
    await page.getByRole('button', { name: /^Pescar/ }).click();
    await page.locator('#drawer [data-tab="boat"]').click();
    await page.getByRole('button', { name: 'Partir' }).first().click();
    await page.locator('#drawer [data-until]').waitFor();
    await page.waitForTimeout(3000);
    await shot('09-barco-saindo');
    const saved = await coins();
    await page.reload();
    await page.waitForFunction(() => window.__mare?.renderer.stats.frames > 5);
    assert.equal(await coins(), saved);
    assert.ok(await page.evaluate(() => window.__mare.store.get().expedition !== null));
  });

  await step('recolher a expedição', async () => {
    // Adianta o relógio da expedição no save em vez de esperar um minuto.
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('mare-mansa:save'));
      save.expedition.endsAt = Date.now() - 1;
      localStorage.setItem('mare-mansa:save', JSON.stringify(save));
    });
    await page.reload();
    await page.waitForFunction(() => window.__mare?.renderer.stats.frames > 5);
    await page.getByRole('button', { name: /^Pescar/ }).click();
    await page.getByRole('button', { name: 'Recolher' }).click();
    const total = await page.evaluate(() => Object.values(window.__mare.store.get().inventory).reduce((a, b) => a + b, 0));
    assert.ok(total >= 3, `inventário: ${total}`);
    await page.getByRole('button', { name: /^Inventário/ }).click();
    await shot('10-inventario');
    await page.keyboard.press('Escape');
  });

  await step('pesca no celular', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /^Pescar/ }).click();
    await goFishing();
    await settle();
    await shot('11-celular-pesca');
    // Subir de nível no meio da pesca: a tela de nível espera a vara ser guardada.
    await page.evaluate(() =>
      window.__mare.store.update((save) => ({ ...save, player: { ...save.player, totalXp: save.player.totalXp + 150 } })),
    );
    const levelUp = page.locator('.level-up');
    assert.ok(await levelUp.isHidden(), 'aviso de nível por cima da pesca');
    await page.getByRole('button', { name: 'Guardar a vara' }).click();
    await levelUp.waitFor();
    await page.getByRole('button', { name: /^Pescar/ }).click();
    assert.ok(await levelUp.isHidden(), 'aviso de nível por cima do painel');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('.guide').isHidden(), 'guia por baixo do aviso de nível');
    await settle();
    await shot('36-nivel-celular');
    // O pior caso: vários níveis de uma vez, com novidades demais para a tela.
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, player: { ...s.player, totalXp: s.player.totalXp + 1500 } })));
    await settle();
    await shot('36b-nivel-muitas-novidades');
    const [card, bar] = await Promise.all([levelUp.boundingBox(), page.locator('.toolbar').boundingBox()]);
    assert.ok(card.y + card.height <= bar.y, 'aviso de nível por cima da barra');
    await page.getByRole('button', { name: 'Continuar' }).click();
    assert.ok(await levelUp.isHidden());
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await step('viewport de celular', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await settle();
    await shot('05-celular');
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('.panel-box:not([hidden]), .camera-controls')]
        .map((e) => e.getBoundingClientRect())
        .some((r) => r.left < 0 || r.right > innerWidth || r.bottom > innerHeight),
    );
    assert.ok(!overflow, 'HUD sai da tela');
  });

  await step('lista rola por dentro do painel', async () => {
    await page.setViewportSize({ width: 1440, height: 700 });
    const drawer = page.locator('#drawer');
    const list = drawer.locator('ul');
    await page.locator('.toolbar [data-panel="build"]').click();
    const sizes = await page.evaluate(() => {
      const box = document.querySelector('#drawer');
      const ul = box.querySelector('ul');
      const [a, b] = [box, ul].map((e) => e.getBoundingClientRect());
      return { boxOver: box.scrollHeight - box.clientHeight, listOver: ul.scrollHeight - ul.clientHeight, inside: b.right <= a.right && b.bottom <= a.bottom };
    });
    assert.ok(sizes.listOver > 50, 'a lista deveria precisar rolar');
    assert.ok(sizes.boxOver <= 0 && sizes.inside, 'a rolagem vaza do painel');
    const title = await drawer.locator('h2').boundingBox();
    await list.evaluate((ul) => (ul.scrollTop = 80));
    // Qualquer mudança no save redesenha o painel; a lista não pode pular.
    await page.evaluate(() => window.__mare.store.update((save) => ({ ...save })));
    assert.equal(await list.evaluate((ul) => ul.scrollTop), 80);
    assert.deepEqual(await drawer.locator('h2').boundingBox(), title, 'o título rolou junto');
    await shot('34-painel-rolagem');
    await drawer.getByRole('tab', { name: 'Enfeites' }).click();
    assert.equal(await list.evaluate((ul) => ul.scrollTop), 0);
    await page.getByRole('button', { name: 'Fechar' }).click();
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  // ---------- Fase 3, na vila de teste (save separado) ----------
  const ready = () => page.waitForFunction(() => window.__mare?.renderer.stats.frames > 5);
  const state = () => page.evaluate(() => window.__mare.store.get());
  /** Acha um volume de toque na tela; se ele estiver fora dela ou embaixo da interface, leva a câmera até lá, como o jogador faria. */
  const find = async (kind, key, id) => {
    await settle();
    const look = (move) => page.evaluate(([kind, key, id, move]) => {
      const { renderer, village } = window.__mare;
      const target = village[kind].pickables.find((p) => p.userData[key] === id);
      if (move) {
        target.updateWorldMatrix(true, false);
        const { x, z } = village.object.worldToLocal(target.getWorldPosition(target.position.clone()));
        renderer.controls.focus(x, z, 0.9);
      }
      return { ...renderer.toScreen(target), width: innerWidth, height: innerHeight };
    }, [kind, key, id, move]);
    const point = await look(false);
    if (point.x > 90 && point.x < point.width - 90 && point.y > 130 && point.y < point.height - 130) return point;
    await look(true);
    await settle();
    return look(false);
  };
  const tapLot = async (lotId) => {
    const point = await find('lots', 'lotId', lotId);
    await page.mouse.click(point.x, point.y);
  };
  /** Adianta obras e produções no save, em vez de esperar. */
  const fastForward = async () => {
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('mare-mansa:save:teste'));
      for (const b of save.buildings) {
        b.readyAt = Date.now() - 1;
        if (b.job) b.job.endsAt = Date.now() - 1;
      }
      localStorage.setItem('mare-mansa:save:teste', JSON.stringify(save));
    });
    await page.reload();
    await ready();
    await settle();
  };

  await step('tutorial até o fim, no celular', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    assert.match(await target(), /^Construções/);
    await page.getByRole('button', { name: /^Construções/ }).click();
    assert.equal(await target(), 'Construir');
    await settle();
    await shot('32-tutorial-celular');
    const [guide, drawer] = await Promise.all(['.guide', '#drawer'].map((s) => page.locator(s).boundingBox()));
    assert.ok(guide.y + guide.height <= drawer.y, 'guia por cima do painel');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('.card', { hasText: 'Mercado' }).getByRole('button', { name: 'Construir' }).click();
    assert.ok(await page.locator('.guide').isHidden(), 'guia por cima da escolha do terreno');
    await tapLot('centro');
    assert.match(await guideText(), /A obra começou/);
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await settle();
    await shot('33-tutorial-fim');
    await page.getByRole('button', { name: 'Valeu, Nico!' }).click();
    assert.ok(await page.locator('.guide').isHidden());
    const save = await state();
    assert.equal(save.tutorial, 'done');
    assert.equal(save.baits.minhoca, 5);
    await page.reload();
    await ready();
    assert.ok(await page.locator('.guide').isHidden(), 'tutorial voltou');
  });

  part = '2';
  await page.setViewportSize({ width: 1440, height: 900 });
  const realSave = () => page.evaluate(() => localStorage.getItem('mare-mansa:save'));
  let realBefore;

  await step('erguer as quatro construções clicando nos terrenos', async () => {
    await page.goto(`${url}?teste`);
    await ready();
    realBefore = await realSave();
    assert.ok(realBefore);
    const plan = [['Mercado', 'leste'], ['Armazém', 'oeste'], ['Peixaria', 'centro'], ['Defumador', 'fundos']];
    for (const [index, [name, lot]] of plan.entries()) {
      await page.getByRole('button', { name: /^Construções/ }).click();
      await page.locator('.card', { hasText: name }).getByRole('button', { name: 'Construir' }).click();
      if (index === 0) {
        await settle();
        await shot('12-terrenos');
      }
      await tapLot(lot);
      assert.equal((await state()).buildings.length, index + 1, `${name} não foi erguido`);
    }
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await page.getByRole('button', { name: 'Afastar' }).click();
    await settle();
    await shot('13-obras');
    await fastForward();
    await page.getByRole('button', { name: 'Afastar' }).click();
    await settle();
    await shot('14-construcoes');
  });

  await step('todos os terrenos da vila aparecem no modo de construção', async () => {
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Afastar' }).click();
    await page.waitForTimeout(900);
    await shot('24-ilha');
    const hidden = await page.evaluate(() => {
      const { renderer, village } = window.__mare;
      return village.lots.pickables
        .filter((p) => {
          // Os das áreas fechadas ficam escondidos.
          if (!p.parent.visible) return false;
          const { x, y } = renderer.toScreen(p);
          return x < 0 || y < 0 || x > innerWidth || y > innerHeight;
        })
        .map((p) => p.userData.lotId);
    });
    assert.deepEqual(hidden, []);
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
  });

  await step('arrastar sobre um terreno não abre o painel', async () => {
    const point = await page.evaluate(() => {
      const { renderer, village } = window.__mare;
      return renderer.toScreen(village.lots.pickables.find((p) => p.userData.lotId === 'centro'));
    });
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.mouse.move(point.x + 60, point.y + 30, { steps: 5 });
    await page.mouse.up();
    assert.ok(await page.locator('#drawer').isHidden());
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
  });

  await step('produzir filé e defumado', async () => {
    for (const lot of ['centro', 'fundos']) {
      await tapLot(lot);
      await page.locator('#drawer').getByRole('button', { name: /^Fazer [2-5]/ }).first().click();
      await shot(`15-producao-${lot}`);
      await page.keyboard.press('Escape');
    }
    assert.ok((await state()).buildings.filter((b) => b.job).length === 2);
    await settle();
    await shot('16-produzindo');
    await fastForward();
    await shot('17-pronto');
    for (const lot of ['centro', 'fundos']) {
      await tapLot(lot);
      await page.locator('#drawer').getByRole('button', { name: 'Recolher' }).click();
      await page.keyboard.press('Escape');
    }
    const keys = Object.keys((await state()).inventory);
    assert.ok(keys.some((k) => k.endsWith(':file')) && keys.some((k) => k.endsWith(':defumado')), keys.join());
  });

  await step('entregar uma encomenda', async () => {
    // Abastece o estoque com o que o primeiro pedido pede.
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('mare-mansa:save:teste'));
      for (const line of save.orders[0].lines) {
        if (line.form === 'despensa') {
          save.pantry[line.speciesId] = line.quantity;
          continue;
        }
        const key = line.form === 'fresco' ? `${line.speciesId}:normal` : `${line.speciesId}:normal:${line.form}`;
        save.inventory[key] = line.quantity;
      }
      localStorage.setItem('mare-mansa:save:teste', JSON.stringify(save));
    });
    await page.reload();
    await ready();
    const before = (await state()).player.coins;
    await page.getByRole('button', { name: /^Mercado/ }).click();
    await shot('18-encomendas');
    await page.locator('#drawer [data-action="deliver"]:enabled').first().click();
    const after = (await state()).player.coins;
    assert.ok(after > before);
    return `${before} → ${after}`;
  });

  await step('construir no celular, arrastando até o terreno', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('mare-mansa:save:teste'));
      save.buildings = [];
      localStorage.setItem('mare-mansa:save:teste', JSON.stringify(save));
    });
    await page.reload();
    await ready();
    await page.getByRole('button', { name: /^Construções/ }).click();
    await page.locator('.card', { hasText: 'Armazém' }).getByRole('button', { name: 'Construir' }).click();
    await settle();
    await shot('19-celular-terrenos');
    // Arrasta a vila para a direita até o terreno oeste aparecer.
    await page.mouse.move(60, 620);
    await page.mouse.down();
    await page.mouse.move(330, 620, { steps: 10 });
    await page.mouse.up();
    await tapLot('oeste');
    assert.equal((await state()).buildings.length, 1);
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await step('abas, melhorias, enfeites, metas e álbum', async () => {
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('mare-mansa:save:teste'));
      Object.assign(save, { upgrades: {}, decorations: [], claimedGoals: [] });
      save.stats.caught = 3;
      save.player.coins = 9000;
      localStorage.setItem('mare-mansa:save:teste', JSON.stringify(save));
    });
    await page.reload();
    await ready();
    const drawer = page.locator('#drawer');
    await page.getByRole('button', { name: /^Metas/ }).click();
    await shot('20-metas');
    await drawer.getByRole('button', { name: 'Receber' }).first().click();
    assert.equal((await state()).claimedGoals.length, 1);
    await page.getByRole('button', { name: /^Construções/ }).click();
    await drawer.getByRole('tab', { name: 'Melhorias' }).click();
    await drawer.locator('[data-action="upgrade"]:enabled').first().click();
    await shot('21-melhorias');
    await drawer.getByRole('tab', { name: 'Enfeites' }).click();
    await shot('46-enfeites');
    await page.getByRole('button', { name: /^Inventário/ }).click();
    await drawer.getByRole('tab', { name: 'Álbum' }).click();
    await shot('22-album');
    await page.keyboard.press('Escape');
  });

  const piece = () => page.evaluate(() => window.__mare.decorating.state);
  const onScreen = (u, v, lift = 0) => page.evaluate(([a, b, c]) => window.__mare.renderer.groundToScreen(a, b, c), [u, v, lift]);

  await step('colocar enfeites, girar, mudar de lugar e devolver', async () => {
    const drawer = page.locator('#drawer');
    const bar = page.locator('.decorating');
    const before = (await state()).player.coins;
    await page.getByRole('button', { name: /^Construções/ }).click();
    await drawer.getByRole('tab', { name: 'Enfeites' }).click();
    await drawer.locator('.card', { hasText: 'Cerquinha' }).locator('[data-action]').click();
    await settle();
    const first = await piece();
    assert.equal(first.refusal, null, 'a sugestão precisa ser um lugar livre');
    // Arrastar a peça move só ela; a câmera fica parada.
    const view = await camera();
    const from = await onScreen(first.u, first.v, 0.6);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 90, from.y - 30, { steps: 8 });
    await page.mouse.up();
    const dragged = await piece();
    assert.ok(dragged.u > first.u + 0.5, JSON.stringify({ first, dragged }));
    assert.deepEqual(await camera(), view);
    // Na água não pode, e o botão avisa.
    await page.evaluate(() => window.__mare.renderer.controls.focus(0, 3, 1.1));
    await settle();
    const sea = await onScreen(-6, 6);
    await page.mouse.click(sea.x, sea.y);
    assert.equal((await piece()).refusal, 'water');
    assert.ok(await bar.getByRole('button', { name: /Colocar/ }).isDisabled());
    await shot('47-enfeite-na-agua');
    await page.evaluate(() => window.__mare.renderer.controls.focus(-9.6, -26, 1.4));
    await settle();
    const lawn = await onScreen(-9.6, -26.6);
    await page.mouse.click(lawn.x, lawn.y);
    // Três cerquinhas seguidas: cada cópia nasce emendada na anterior.
    for (let i = 0; i < 3; i++) await bar.getByRole('button', { name: /Colocar/ }).click();
    // Girar a quarta não a solta da vizinha: vira um canto válido.
    await bar.getByRole('button', { name: 'Girar' }).click();
    assert.equal((await piece()).refusal, null);
    await shot('48-cerquinhas');
    await bar.getByRole('button', { name: 'Fechar' }).click();
    const placed = (await state()).decorations;
    assert.equal(placed.length, 3);
    assert.ok(Math.abs(Math.hypot(placed[1].u - placed[0].u, placed[1].v - placed[0].v) - 1.4) < 0.01);
    assert.equal((await state()).player.coins, before - 75);
    // Tocar numa peça da vila a pega de volta.
    await settle();
    const at = await onScreen(placed[2].u, placed[2].v, 0.3);
    await page.mouse.click(at.x, at.y);
    assert.equal((await piece())?.index, 2);
    await bar.getByRole('button', { name: 'Girar' }).click();
    await shot('49-mudar-enfeite');
    await bar.getByRole('button', { name: /Devolver/ }).click();
    assert.equal((await state()).decorations.length, 2);
    assert.equal((await state()).player.coins, before - 50);
  });

  await step('enfeitar no celular, com o dedo', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /^Construções/ }).click();
    await page.locator('#drawer').getByRole('tab', { name: 'Enfeites' }).click();
    await page.locator('#drawer .card', { hasText: 'Banco de madeira' }).locator('[data-action]').click();
    await settle();
    const { u, v, refusal } = await piece();
    assert.equal(refusal, null);
    const at = await onScreen(u, v, 0.6);
    const box = await page.locator('.decorating').boundingBox();
    assert.ok(at.y < box.y - 20 && at.x > 20 && at.x < 370, 'a barra cobre a peça');
    await shot('50-celular-enfeite');
    await page.locator('.decorating').getByRole('button', { name: /Colocar/ }).click();
    await page.keyboard.press('Escape');
    assert.equal(await piece(), null);
    assert.equal((await state()).decorations.length, 3);
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await step('reformar uma construção, que segue funcionando', async () => {
    const drawer = page.locator('#drawer');
    // Termina a obra que o passo do celular deixou começada.
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, buildings: s.buildings.map((b) => ({ ...b, readyAt: 1 })) })));
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Construções/ }).click();
    await drawer.getByRole('tab', { name: 'Prédios' }).click();
    const card = drawer.locator('.card', { hasText: 'Armazém' });
    assert.match(await card.textContent(), /Nível 1/);
    const back = drawer.getByRole('button', { name: 'Voltar' });
    assert.ok(await back.isHidden(), 'voltar sem ter de onde');
    await card.getByRole('button', { name: 'Abrir' }).click();
    await drawer.getByRole('tab', { name: 'Reforma' }).click();
    await shot('43-reforma');
    const before = (await state()).player.coins;
    await drawer.getByRole('button', { name: 'Reformar' }).click();
    const warehouse = (save) => save.buildings.find((b) => b.buildingId === 'warehouse');
    const after = await state();
    assert.equal(warehouse(after).level, 2);
    assert.ok(after.player.coins < before);
    assert.match(await drawer.textContent(), /90 lugares/);
    await shot('44-em-reforma');
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, buildings: s.buildings.map((b) => (b.upgradedAt ? { ...b, upgradedAt: Date.now() + 700 } : b)) })));
    await page.waitForFunction(() => /Armazém nível 2/.test(document.querySelector('#drawer').textContent));
    assert.match(await drawer.textContent(), /150 lugares/);
    await back.click();
    assert.equal(await drawer.locator('h2').textContent(), 'Construções');
    assert.match(await card.textContent(), /Nível 2/);
    assert.ok(await back.isHidden(), 'voltar continua à vista no começo');
    await page.keyboard.press('Escape');
    await settle();
    await shot('45-reformado');
  });

  await step('trocar o piso das estradas', async () => {
    const drawer = page.locator('#drawer');
    const keep = await state();
    const roads = (level) => page.evaluate((l) => window.__mare.store.update((s) => ({ ...s, roads: { level: l, upgradedAt: 0 } })), level);
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, player: { ...s.player, coins: 9000 } })));
    await page.getByRole('button', { name: /^Construções/ }).click();
    await drawer.getByRole('tab', { name: 'Terrenos' }).click();
    const card = drawer.locator('.card', { hasText: 'Próximo piso' });
    assert.match(await card.textContent(), /Terra batida.*Cascalho/s);
    await shot('60-estradas');
    await card.getByRole('button', { name: 'Melhorar' }).click();
    assert.equal((await state()).player.coins, 6500);
    assert.equal((await state()).roads.level, 2);
    assert.match(await drawer.textContent(), /trocando o piso/);
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, roads: { ...s.roads, upgradedAt: Date.now() + 700 } })));
    await page.waitForFunction(() => /Estradas novas/.test(document.querySelector('.toast').textContent));
    await page.keyboard.press('Escape');
    for (const level of [3, 4]) {
      await roads(level);
      await page.waitForTimeout(300);
      await shot(`61-piso-${level}`);
    }
    await page.evaluate((save) => window.__mare.store.update(() => save), keep);
  });

  await step('abrir uma área nova e construir nela', async () => {
    const drawer = page.locator('#drawer');
    const keep = await state();
    await page.evaluate(() => {
      const { store, renderer } = window.__mare;
      store.update((s) => ({ ...s, player: { ...s.player, coins: 60000, totalXp: 12000 } }));
      renderer.controls.focus(-31, -8, 1);
    });
    await page.locator('.level-up').getByRole('button', { name: 'Continuar' }).click();
    await settle();
    await shot('51-mata-fechada');
    // Tocar na placa abre a ficha da área.
    const sign = await onScreen(-31.4, -7.4, 0.9);
    await page.mouse.click(sign.x, sign.y);
    // Um morador na frente atende o primeiro toque; o segundo o atravessa.
    if (await drawer.isHidden()) await page.mouse.click(sign.x, sign.y);
    assert.match(await drawer.textContent(), /Enseada dos Coqueiros/);
    await drawer.getByRole('button', { name: 'Abrir' }).click();
    assert.equal((await state()).player.coins, 30000);
    assert.ok((await state()).areas.enseada > Date.now());
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, areas: { enseada: Date.now() + 1.2e6 } })));
    await page.waitForTimeout(1200);
    await shot('52-limpando');
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, areas: { enseada: Date.now() + 700 } })));
    await page.waitForFunction(() => /o caminho está aberto/.test(document.querySelector('.toast').textContent));
    await page.getByRole('button', { name: /^Construções/ }).click();
    await drawer.getByRole('tab', { name: 'Prédios' }).click();
    await drawer.locator('.card', { hasText: 'Quiosque da Praia' }).getByRole('button', { name: 'Construir' }).click();
    await page.evaluate(() => window.__mare.renderer.controls.focus(-38, -9.5, 0.85));
    await settle();
    await shot('53-area-aberta');
    await tapLot('enseada-1');
    assert.equal((await state()).buildings.at(-1).lotId, 'enseada-1');
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, buildings: s.buildings.map((b) => ({ ...b, readyAt: 1 })) })));
    await page.waitForTimeout(700);
    await shot('54-quiosque');
    await page.evaluate((save) => window.__mare.store.update(() => save), keep);
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await settle();
  });

  await step('horta e cozinha: plantar, colher na vila e preparar um prato', async () => {
    const drawer = page.locator('#drawer');
    const patch = (change) => page.evaluate(change);
    const tapPlot = async (index) => {
      await settle();
      const point = await page.evaluate((i) => {
        const { renderer, village } = window.__mare;
        return renderer.toScreen(village.garden.pickables.find((p) => p.userData.plot === i));
      }, index);
      await page.mouse.click(point.x, point.y);
    };
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await tapPlot(0);
    assert.equal(await drawer.locator('h2').textContent(), 'Horta');
    await drawer.locator('.card', { hasText: 'Tomate' }).getByRole('button', { name: 'Plantar 3' }).click();
    assert.equal((await state()).garden.filter((p) => p.cropId === 'tomate').length, 3);
    await drawer.locator('[data-action="buy-plot"]').click();
    assert.equal((await state()).garden.length, 4);
    await shot('37-horta-plantada');
    await page.keyboard.press('Escape');
    // Adianta o relógio das plantas em vez de esperar.
    await patch(() => window.__mare.store.update((s) => ({ ...s, garden: s.garden.map((p) => ({ ...p, readyAt: p.cropId ? 1 : 0 })) })));
    await tapPlot(1);
    assert.equal((await state()).pantry.tomate, 2, 'tocar no canteiro pronto deveria colher');
    await page.getByRole('button', { name: /^Horta/ }).click();
    await shot('38-horta-pronta');
    await drawer.getByRole('button', { name: 'Colher os 2 prontos' }).click();
    assert.equal((await state()).pantry.tomate, 6);
    await patch(() =>
      window.__mare.store.update((s) => ({
        ...s,
        buildings: [...s.buildings, { buildingId: 'kitchen', lotId: 'ponta-oeste', readyAt: 0, job: null }],
        inventory: { ...s.inventory, 'sardinha:normal': 4 },
      })),
    );
    await drawer.getByRole('tab', { name: 'Cozinha' }).click();
    await drawer.locator('.card', { hasText: 'Escabeche' }).getByRole('button', { name: 'Cozinhar' }).click();
    assert.equal((await state()).kitchen.jobs.length, 1);
    await shot('39-cozinha');
    await patch(() => window.__mare.store.update((s) => ({ ...s, kitchen: { ...s.kitchen, jobs: s.kitchen.jobs.map((j) => ({ ...j, endsAt: 1 })) } })));
    await drawer.getByRole('button', { name: 'Servir' }).click();
    assert.equal((await state()).pantry.escabeche, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await settle();
    await shot('40-cozinha-celular');
    await drawer.getByRole('tab', { name: 'Canteiros' }).click();
    await shot('41-horta-celular');
    const overflow = await page.evaluate(() => {
      const bar = document.querySelector('.toolbar').getBoundingClientRect();
      return [...document.querySelectorAll('.toolbar button span')].some((s) => s.getBoundingClientRect().right > bar.right || s.scrollWidth > s.parentElement.clientWidth);
    });
    assert.ok(!overflow, 'nome cortado na barra do celular');
    // No celular o primeiro toque aproxima a câmera; o segundo colhe.
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await patch(() => window.__mare.store.update((s) => ({ ...s, garden: s.garden.map((p, i) => (i ? p : { cropId: 'tomate', plantedAt: 1, readyAt: 2 })) })));
    const tomatoes = (await state()).pantry.tomate ?? 0;
    await tapPlot(0);
    await settle();
    assert.equal((await state()).pantry.tomate ?? 0, tomatoes, 'o primeiro toque no celular só aproxima');
    await shot('41b-horta-celular-perto');
    await tapPlot(0);
    assert.equal((await state()).pantry.tomate, tomatoes + 2, 'o segundo toque deveria colher');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.keyboard.press('Escape');
  });

  await step('quem volta é recebido com as novidades', async () => {
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, garden: s.garden.map((p, i) => (i ? p : { cropId: 'tomate', plantedAt: 1, readyAt: 2 })) })));
    await page.reload();
    await ready();
    assert.match(await page.locator('.talk p').textContent(), /um canteiro está no ponto de colher/);
    await settle();
    await shot('42-de-volta');
    await page.locator('.talk').waitFor({ state: 'hidden', timeout: 15_000 });
  });

  await step('moradores, loja de pesca, iscas e restaurante', async () => {
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    const tap = async (kind, id) => {
      const point = await find(kind, kind === 'places' ? 'placeId' : 'residentId', id);
      await page.mouse.click(point.x, point.y);
    };
    await tap('residents', 'lia');
    await page.locator('.talk').waitFor();
    await shot('25-morador');
    const drawer = page.locator('#drawer');
    await tap('places', 'tackle');
    assert.equal(await page.locator('#drawer h2').textContent(), 'Loja de Pesca');
    await shot('26-loja');
    await drawer.getByRole('tab', { name: 'Iscas' }).click();
    await drawer.locator('[data-action="bait"]:enabled').first().click();
    assert.equal((await state()).activeBait, 'minhoca');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Pescar/ }).click();
    await goFishing();
    assert.equal((await state()).baits.minhoca, 10, 'isca gasta antes do lance');
    await throwLine();
    assert.equal((await state()).baits.minhoca, 9);
    await page.getByRole('button', { name: 'Guardar a vara' }).click();
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await tap('places', 'restaurant');
    assert.match(await page.locator('#drawer').textContent(), /Peixe do dia/);
    await shot('27-restaurante');
    await page.keyboard.press('Escape');
    for (let i = 0; i < 1; i++) await page.getByRole('button', { name: 'Afastar' }).click();
    await page.waitForTimeout(1500);
    await shot('28-vila-viva');
  });

  await step('amizade: conversar, presentear e ler a história', async () => {
    const drawer = page.locator('#drawer');
    await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, inventory: { ...s.inventory, 'corvina:normal': 2 }, friends: { cida: { points: 3, giftDay: 0, chatDay: 0, tastes: [] } } })));
    await page.getByRole('button', { name: /^Metas/ }).click();
    await drawer.getByRole('tab', { name: 'Moradores' }).click();
    await shot('55-moradores');
    await drawer.locator('.card', { hasText: 'Dona Cida' }).getByRole('button', { name: 'Visitar' }).click();
    await shot('56-presente');
    const before = (await state()).player.coins;
    await drawer.locator('.card', { hasText: 'Corvina' }).getByRole('button', { name: 'Dar' }).click();
    assert.match(await drawer.textContent(), /A banca da esquina/);
    assert.equal((await state()).player.coins, before + 60);
    await shot('57-historia');
    await drawer.getByRole('button', { name: 'Voltar' }).click();
    assert.equal(await drawer.getByRole('tab', { name: 'Moradores' }).getAttribute('aria-selected'), 'true');
    await drawer.locator('.card', { hasText: 'Dona Cida' }).getByRole('button', { name: 'Visitar' }).click();
    await drawer.getByRole('tab', { name: 'Presente' }).click();
    assert.match(await drawer.textContent(), /O presente de hoje já foi/);
    await page.setViewportSize({ width: 390, height: 844 });
    await settle();
    await shot('58-amizade-celular');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.keyboard.press('Escape');
    // A conversa mostra os corações e leva ao presente.
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    await settle();
    const talk = page.locator('.talk');
    for (let i = 0; i < 4 && (await talk.isHidden()); i++) {
      const lia = await page.evaluate(() => window.__mare.renderer.toScreen(window.__mare.village.residents.pickables.find((p) => p.userData.residentId === 'lia')));
      await page.mouse.click(lia.x, lia.y);
    }
    await page.waitForTimeout(400);
    await shot('59-conversa');
    await talk.getByRole('button', { name: 'Dar presente' }).click();
    assert.equal(await drawer.locator('h2').textContent(), 'Lia');
    await page.keyboard.press('Escape');
  });

  await step('renda passiva: erguer, recolher e receber o inquilino', async () => {
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    const before = (await state()).player.coins;
    const lot = await page.evaluate(() => {
      const { store } = window.__mare;
      const taken = new Set(store.get().buildings.map((b) => b.lotId));
      const free = ['centro', 'leste', 'oeste', 'fundos', 'noroeste', 'norte', 'nordeste', 'ponta-oeste', 'ponta-leste'].filter((l) => !taken.has(l));
      const readyAt = Date.now() - 5 * 3600000;
      const added = ['cottage', 'oysters', 'inn'].map((buildingId, i) => ({ buildingId, lotId: free[i], readyAt, job: null }));
      store.update((s) => ({ ...s, buildings: [...s.buildings, ...added] }));
      return free[0];
    });
    await settle();
    const point = await page.evaluate((id) => {
      const { renderer, village } = window.__mare;
      return renderer.toScreen(village.lots.pickables.find((p) => p.userData.lotId === id));
    }, lot);
    await shot('29-renda');
    // Um morador pode estar passando na frente: tenta de novo até ele sair.
    for (let i = 0; i < 3; i++) {
      await page.mouse.click(point.x, point.y);
      if (await page.locator('#drawer').isVisible()) break;
      await page.waitForTimeout(1500);
    }
    const drawer = page.locator('#drawer');
    assert.equal(await drawer.locator('h2').textContent(), 'Casa de Pescador');
    await shot('30-cofre');
    assert.ok(await page.evaluate(() => window.__mare.village.residents.pickables.find((p) => p.userData.residentId === 'zeca').parent.visible));
    await drawer.getByRole('button', { name: 'Recolher' }).click();
    assert.equal((await state()).player.coins, before + 160);
    assert.ok(await drawer.getByRole('button', { name: 'Recolher' }).isDisabled());
    await page.keyboard.press('Escape');
  });

  await step('som toca, desliga e a escolha é lembrada', async () => {
    const level = async () => {
      let peak = 0;
      for (let i = 0; i < 12; i++) {
        peak = Math.max(peak, await page.evaluate(() => window.__mare.sound.level()));
        await page.waitForTimeout(150);
      }
      return peak;
    };
    await page.getByRole('button', { name: 'Centralizar a vila' }).click();
    assert.ok(await page.evaluate(() => window.__mare.sound.running), 'áudio não iniciou');
    const on = await level();
    assert.ok(on > 0.01, `sem sinal: ${on}`);
    assert.ok(on < 1, `estourando: ${on}`);
    assert.equal(await page.evaluate(() => window.__mare.sound.loaded), 13, 'faltam gravações');
    await page.getByRole('button', { name: 'Ajustes' }).click();
    await page.getByRole('button', { name: 'Música' }).click();
    await page.getByRole('button', { name: 'Sons', exact: true }).click();
    await page.waitForTimeout(900);
    const off = await level();
    assert.ok(off < 0.01, `ainda tocando: ${off}`);
    await shot('31-som');
    await page.reload();
    await page.locator('#boot').waitFor({ state: 'hidden', timeout: 60000 });
    await page.getByRole('button', { name: 'Ajustes' }).click();
    assert.equal(await page.getByRole('button', { name: 'Música' }).getAttribute('aria-pressed'), 'false');
    await page.getByRole('button', { name: 'Música' }).click();
    await page.getByRole('button', { name: 'Sons', exact: true }).click();
    await page.locator('#scene').click({ position: { x: 200, y: 850 } });
    assert.ok(await page.locator('.options').isHidden(), 'ajustes continuam abertos');
    return `pico ${on.toFixed(2)}`;
  });

  await step('vila de teste não altera o save real', async () => {
    assert.equal(await realSave(), realBefore);
  });

  // ---------- festas e mares ----------
  part = '3';
  const poll = (check, arg) => page.waitForFunction(check, arg, { timeout: 15_000 });
  const openTab = async (panel, tab) => {
    await page.locator(`.toolbar [data-panel="${panel}"]`).click();
    await page.locator(`#drawer [data-tab="${tab}"]`).click();
  };

  await step('festa: entregar tudo dá um enfeite, que vai para a vila', async () => {
    // Uma data fixa, para sempre haver festa: meio de junho.
    await page.clock.install({ time: new Date('2027-06-15T15:00:00Z') });
    await page.goto(`${url}?teste`);
    await ready();
    await poll(() => !!window.__mare.store.get().festivals.junina);
    await page.evaluate(() => window.__mare.store.update((s) => {
      const lines = s.festivals.junina.lines;
      const all = (food) => Object.fromEntries(lines.filter((l) => (l.form === 'despensa') === food).map((l) => [food ? l.speciesId : `${l.speciesId}:normal`, 40]));
      return { ...s, inventory: all(false), pantry: all(true), decorations: [], player: { ...s.player, coins: 200000, totalXp: 60000 } };
    }));
    if (await page.locator('.level-up').isVisible()) await page.locator('[data-dismiss]').click();
    await page.locator('.camera-controls [data-camera="resetCamera"]').click();
    await settle();
    await shot('40-barco-da-festa');
    await openTab('goals', 'festivals');
    await settle();
    await shot('41-festa');
    for (let left = await page.locator('[data-action="contribute"]').count(); left > 0; left--) await page.locator('[data-action="contribute"]').first().click();
    assert.equal(await page.locator('[data-action="contribute"]').count(), 0);
    await page.locator('#drawer [data-action="decorate"]').click();
    await page.locator('[data-confirm]').click();
    assert.deepEqual((await state()).decorations.map((d) => d.id), ['bonfire']);
    await page.keyboard.press('Escape');
    await settle();
    await shot('42-fogueira');
  });

  await step('carta náutica leva a cena até outro mar, e guardar a vara traz de volta', async () => {
    for (const sea of ['recife', 'aguas-profundas', 'mar-aberto', 'ilha-tropical']) {
      await page.evaluate(() => window.__mare.store.update((s) => ({ ...s, inventory: {}, player: { ...s.player, coins: 200000, totalXp: 600000 } })));
      await openTab('fishing', 'fish');
      await page.locator(`[data-action="see-sea"][data-arg="${sea}"]`).click();
      await page.locator(`[data-action="chart"][data-arg="${sea}"]`).click();
      assert.equal((await state()).sea, sea);
      await page.locator('#drawer [data-action="cast"]').click();
      assert.equal(await page.evaluate(() => window.__mare.fishing.state.phase), 'travel');
      await page.waitForTimeout(900);
      if (sea === 'recife') await shot('43-viagem');
      await poll(() => window.__mare.fishing.state?.phase === 'aiming' && Math.hypot(window.__mare.renderer.controls.state.u, window.__mare.renderer.controls.state.v) > 40);
      await page.waitForTimeout(900);
      await shot(`43-${sea}`);
      await page.setViewportSize({ width: 390, height: 844 });
      await settle();
      await shot(`43-${sea}-celular`);
      await page.setViewportSize({ width: 1440, height: 900 });
      const { drawCalls, triangles } = await page.evaluate(() => window.__mare.renderer.stats);
      console.log(`      ${sea}: ${drawCalls} draw calls, ${triangles} triângulos`);
      await page.getByRole('button', { name: 'Guardar a vara' }).click();
      await poll(() => Math.hypot(window.__mare.renderer.controls.state.u, window.__mare.renderer.controls.state.v) < 12);
    }
    await settle();
    await shot('44-de-volta');
  });

  // Duas vilas 3D ao mesmo tempo: qualidade baixa, para caber na memória de um computador comum.
  part = '4';
  await step('conta, amizade, visita e agrado entre dois aparelhos', async () => {
    await page.goto(`${url}?teste&qualidade=baixa`);
    await ready();
    const other = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    other.on('pageerror', (e) => problems.push(`pageerror (amigo): ${e.message}`));
    const signUp = async (p, name) => {
      await p.locator('[data-social]').click();
      await p.fill('.social [name=name]', name);
      await p.fill('.social [name=password]', 'marmansinho');
      await p.keyboard.press('Enter');
      await p.locator('.code.big').waitFor();
      await p.locator('[data-action=kept]').click();
      return p.locator('.social .code').textContent();
    };
    await fetch(`${url}api/health`);
    await other.goto(`${url}?teste&qualidade=baixa`);
    await other.waitForFunction(() => window.__mare?.renderer.stats.frames > 5, null, { timeout: 40_000 });
    const code = await signUp(other, 'Vila do teste');
    await signUp(page, 'Porto do teste');
    await page.fill('.social [name=code]', code.toLowerCase());
    await page.keyboard.press('Enter');
    await page.locator('[data-action=visit-friend]').waitFor();
    await shot('45-amigos');
    await page.locator('[data-action=visit-friend]').click();
    await page.locator('.visiting-bar:not([hidden])').waitFor();
    assert.ok(await page.locator('.toolbar').isHidden(), 'barra à vista na casa dos outros');
    await settle();
    await shot('46-visita');
    await page.locator('[data-action=leave-treat]').click();
    await page.locator('[data-action=leave-treat]:disabled').waitFor();
    await page.locator('[data-action=go-home]').click();
    await poll(() => !document.querySelector('.curtain').classList.contains('closed'));
    assert.ok(await page.locator('.toolbar').isVisible());
    await other.evaluate(() => window.__mare.cloud.refresh());
    await other.locator('[data-action=open-treats]').click();
    await other.waitForFunction(() => window.__mare.store.get().player.coins === 5160);
    // Recarregar traz a mesma vila, agora do servidor.
    const before = await state();
    await page.evaluate(() => window.__mare.cloud.flush());
    await page.reload();
    await ready();
    await poll(() => window.__mare.cloud.status === 'saved');
    assert.deepEqual((await state()).decorations, before.decorations);
    assert.equal((await state()).player.coins, before.player.coins);
    await other.context().close();
  });

  await step('a mesma vila em duas abas: só a última joga', async () => {
    const second = await context.newPage();
    await second.goto(`${url}?teste&qualidade=baixa`);
    await second.waitForFunction(() => window.__mare?.renderer.stats.frames > 5, null, { timeout: 40_000 });
    await page.getByRole('button', { name: 'Continuar aqui' }).waitFor();
    await second.close();
  });

  part = only ?? part;
  await step('console sem erros nem avisos', async () => {
    assert.equal(problems.length, 0, problems.join('\n'));
  });
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = failed ? 1 : 0;
