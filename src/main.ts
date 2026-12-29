import { startGame } from './app/Game';
import './ui/styles.css';

const boot = document.getElementById('boot')!;

startGame(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('hud')!)
  .then((game) => {
    boot.hidden = true;
    // Gancho usado apenas pelo teste de fumaça em desenvolvimento.
    if (import.meta.env.DEV) Object.assign(window, { __mare: game });
  })
  .catch((error: unknown) => {
    console.error(error);
    boot.textContent = 'Não foi possível abrir a vila. Verifique se o navegador tem WebGL 2 ativado.';
  });
