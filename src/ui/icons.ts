const svg = (body: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Moeda colorida: a do preço e a que voa até o contador. */
export const COIN =
  '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f5bd45" stroke="#a8700f" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="#ffd97a"/></svg>';

/** Estrela da experiência. */
export const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="#5cc0b4" stroke="#1c6660" stroke-width="2" stroke-linejoin="round"/></svg>';

/** Coração da amizade; a cor vem da folha de estilo. */
export const HEART =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.3A4.9 4.9 0 0112 6.6a4.9 4.9 0 019.5 1.7c0 3.7-2.5 7.2-9.5 12.2z" stroke-width="2" stroke-linejoin="round"/></svg>';

export const ICONS = {
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  back: svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  home: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
  music: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  speaker: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>'),
  options: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  rotate: svg('<path d="M18.5 15.8A7.5 7.5 0 1117.4 6.8L20 9.2"/><path d="M20 4v5.2h-5.2"/>'),
  move: svg('<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
  friends: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 2.8-6.5 6.5-6.5s6.5 2.5 6.5 6.5"/><path d="M16 4.8a3.5 3.5 0 010 6.4M18 14c2.2.9 3.5 3 3.5 6"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
} as const;
