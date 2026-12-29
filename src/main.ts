import { startGame } from './app/Game';
import { INITIAL_SAVE, SAVE_KEY } from './config/game';
import { addCoins } from './gameplay/economy';
import type { SaveRepository } from './services/SaveRepository';
import { LocalStorageSaveRepository } from './services/LocalStorageSaveRepository';
import './ui/styles.css';

const boot = document.getElementById('boot')!;

async function createRepository() {
  // `?novo` (só em desenvolvimento) começa sempre do zero, para ver o tutorial.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('novo')) {
    const fresh = new LocalStorageSaveRepository(`${SAVE_KEY}:novo`);
    await fresh.save(INITIAL_SAVE);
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

/** `?moedas=5000` (só em desenvolvimento) soma moedas ao save uma única vez. */
async function grantCoins(saves: SaveRepository): Promise<SaveRepository> {
  if (!import.meta.env.DEV) return saves;
  const url = new URL(location.href);
  const amount = Number(url.searchParams.get('moedas'));
  if (!Number.isInteger(amount) || amount <= 0) return saves;
  await saves.save(addCoins((await saves.load()) ?? INITIAL_SAVE, amount));
  // Tira o parâmetro do endereço para recarregar não somar de novo.
  url.searchParams.delete('moedas');
  history.replaceState(null, '', url);
  return saves;
}

createRepository()
  .then(grantCoins)
  .then((saves) => startGame(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('hud')!, saves))
  .then((game) => {
    boot.hidden = true;
    // Gancho usado apenas pelo teste de fumaça em desenvolvimento.
    if (import.meta.env.DEV) Object.assign(window, { __mare: game });
  })
  .catch((error: unknown) => {
    console.error(error);
    boot.textContent = 'Não foi possível abrir a vila. Verifique se o navegador tem WebGL 2 ativado.';
  });
