const FADE_MS = 260;

/** Cortina azul entre dois lugares: fecha, troca a cena e abre. */
export function mountCurtain(root: HTMLElement): (change: () => void) => void {
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  root.append(curtain);
  let timer = 0;
  // Duas trocas seguidas: valem as duas, na ordem.
  let changes: (() => void)[] = [];
  return (change) => {
    changes.push(change);
    curtain.classList.add('closed');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const due = changes;
      changes = [];
      for (const run of due) run();
      // Um quadro para o cenário novo ser desenhado antes de abrir.
      requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.remove('closed')));
    }, FADE_MS);
  };
}
