import { startGame } from './app/Game';
import { SAVE_KEY } from './config/game';
import { LocalStorageSaveRepository } from './services/LocalStorageSaveRepository';
import './ui/styles.css';

const boot = document.getElementById('boot')!;

async function createRepository() {
  // `?teste` (só em desenvolvimento) não toca no progresso real.
  if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('teste')) {
    return new LocalStorageSaveRepository(SAVE_KEY);
  }
  const repository = new LocalStorageSaveRepository(`${SAVE_KEY}:teste`);
  if (!(await repository.load())) await repository.save((await import('./app/testSave')).TEST_SAVE);
  return repository;
}

createRepository()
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
