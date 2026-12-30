import { startGame } from './app/Game';
import { INITIAL_SAVE, SAVE_KEY } from './config/game';
import { addCoins } from './gameplay/economy';
import { isQualityLevel, type QualityLevel } from './render/quality';
import type { SaveRepository } from './services/SaveRepository';
import { LocalStorageSaveRepository } from './services/LocalStorageSaveRepository';
import './ui/styles/index.css';

const boot = document.getElementById('boot')!;

function showTaken(): void {
  boot.innerHTML = '<div><p>A vila abriu em outra aba.</p><button type="button">Continuar aqui</button></div>';
  boot.querySelector('button')!.addEventListener('click', () => location.reload());
  boot.hidden = false;
}

/** Cada save de desenvolvimento tem a própria conta, separada da real. */
const params = new URLSearchParams(import.meta.env.DEV ? location.search : '');
const accountKey = `${SAVE_KEY}:${params.has('novo') ? 'novo:' : params.has('teste') ? 'teste:' : ''}conta`;

async function createRepository() {
  // `?novo` (só em desenvolvimento) começa sempre do zero, para ver o tutorial.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('novo')) {
    const fresh = new LocalStorageSaveRepository(`${SAVE_KEY}:novo`);
    await fresh.save(INITIAL_SAVE);
    localStorage.removeItem(accountKey);
    return fresh;
  }
  // `?teste` (só em desenvolvimento) não toca no progresso real.
  if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('teste')) {
    return new LocalStorageSaveRepository(SAVE_KEY);
  }
  const repository = new LocalStorageSaveRepository(`${SAVE_KEY}:teste`);
  if (!(await repository.load())) await repository.save((await import('./app/testSave')).TEST_SAVE);
  return repository;
}

/**
 * Só em desenvolvimento, uma única vez por endereço aberto: `?moedas=5000` soma moedas, `?nivel=max` (ou um número)
 * sobe o nível e `?pronto` termina as obras. O primeiro `?nivel` guarda uma cópia do save, que `?nivel=voltar` traz de volta.
 */
async function applyGrants(saves: SaveRepository): Promise<SaveRepository> {
  if (!import.meta.env.DEV) return saves;
  const url = new URL(location.href);
  const coins = Number(url.searchParams.get('moedas'));
  const level = url.searchParams.get('nivel');
  const finish = url.searchParams.has('pronto');
  if (!coins && !level && !finish) return saves;
  const { finishAll, raiseTo } = await import('./app/devGrants');
  let save = (await saves.load()) ?? INITIAL_SAVE;
  if (level) {
    const kept = `${accountKey}:antes-do-nivel`;
    const before = new LocalStorageSaveRepository(kept);
    const copy = await before.load();
    if (level === 'voltar') {
      save = copy ?? save;
      localStorage.removeItem(kept);
    } else {
      if (!copy) await before.save(save);
      save = raiseTo(save, level);
    }
  }
  if (Number.isInteger(coins) && coins > 0) save = addCoins(save, coins);
  if (finish) save = finishAll(save, Date.now());
  await saves.save(save);
  // Tira os parâmetros do endereço para recarregar não repetir.
  for (const name of ['moedas', 'nivel', 'pronto']) url.searchParams.delete(name);
  history.replaceState(null, '', url);
  return saves;
}

/** `?qualidade=baixa|media|alta` (só em desenvolvimento) fixa o nível e desliga a medição. */
function forcedQuality(): QualityLevel | undefined {
  const level = import.meta.env.DEV ? new URLSearchParams(location.search).get('qualidade') : null;
  return isQualityLevel(level) ? level : undefined;
}

createRepository()
  .then(applyGrants)
  .then((saves) => startGame(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('hud')!, saves, forcedQuality(), accountKey, showTaken))
  .then((game) => {
    boot.hidden = true;
    // Gancho usado apenas pelo teste de fumaça em desenvolvimento.
    if (import.meta.env.DEV) Object.assign(window, { __mare: game });
  })
  .catch((error: unknown) => {
    console.error(error);
    boot.textContent = 'Não foi possível abrir a vila. Verifique se o navegador tem WebGL 2 ativado.';
  });
