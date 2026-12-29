/** Desenho próprio de cada espécie, em SVG. */
interface Look {
  body: string;
  fin: string;
  /** Altura relativa do corpo. */
  height: number;
  mark?: 'stripe' | 'spots';
}

const LOOKS: Record<string, Look> = {
  sardinha: { body: '#8fb8d0', fin: '#5d87a6', height: 0.62, mark: 'stripe' },
  manjuba: { body: '#cfd9dc', fin: '#93a8ae', height: 0.48, mark: 'stripe' },
  tainha: { body: '#a9b59b', fin: '#74836a', height: 0.78, mark: 'stripe' },
  corvina: { body: '#d9b46a', fin: '#a87c38', height: 0.9 },
  robalo: { body: '#7f9bab', fin: '#4d6d80', height: 0.82, mark: 'stripe' },
  pescada: { body: '#e3a5a0', fin: '#b86f6b', height: 0.74 },
  linguado: { body: '#b89972', fin: '#86694a', height: 1.15, mark: 'spots' },
  garoupa: { body: '#d0704c', fin: '#99452c', height: 1.1, mark: 'spots' },
};

export function fishIcon(speciesId: string, hidden = false): string {
  const look = LOOKS[speciesId] ?? LOOKS.sardinha!;
  const h = 11 * look.height;
  const body = hidden ? '#b7a98c' : look.body;
  const fin = hidden ? '#b7a98c' : look.fin;
  const mark = hidden
    ? ''
    : look.mark === 'stripe'
      ? `<path d="M9 16H27" stroke="${fin}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`
      : look.mark === 'spots'
        ? `<g fill="${fin}"><circle cx="16" cy="13" r="1.6"/><circle cx="22" cy="18" r="1.4"/><circle cx="24" cy="12" r="1"/></g>`
        : '';
  return `<svg class="fish-icon" viewBox="0 0 44 32" aria-hidden="true">
    <path d="M30 16L42 ${16 - h * 0.8}Q38 16 42 ${16 + h * 0.8}Z" fill="${fin}"/>
    <path d="M14 ${16 - h * 0.8}Q22 ${16 - h * 1.45} 27 ${16 - h * 0.6}Z" fill="${fin}"/>
    <path d="M3 16C10 ${16 - h * 1.35} 27 ${16 - h} 33 16C27 ${16 + h} 10 ${16 + h * 1.35} 3 16Z" fill="${body}"/>
    ${mark}${hidden ? '<text x="18" y="21" font-size="13" font-weight="800" fill="#fff6e0" text-anchor="middle">?</text>' : `<circle cx="10" cy="${16 - h * 0.2}" r="2" fill="#2d2019"/>`}
  </svg>`;
}
