import { RESIDENTS } from '../data/residents';

const SKIN = '#f2c29b';
const SKIN_SHADE = '#e0a67c';
const INK = '#2d2019';
const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

interface Look {
  sky: string;
  /** Cabelo que passa por trás da cabeça. */
  back?(hair: string): string;
  /** Franja, barba e bigode. */
  face?(hair: string): string;
  hat?(color: string): string;
  /** Detalhe da roupa. */
  outfit?: string;
}

const straw = (color: string): string =>
  `<path d="M20 22C20 7 44 7 44 22Z" fill="${color}"/><path d="M22 21C22 15 26 12 31 12C27 15 26 18 26 21Z" fill="#fff" stroke="none" opacity=".28"/><path d="M20 19Q32 24 44 19V23Q32 28 20 23Z" fill="${INK}" stroke="none" opacity=".28"/><path d="M10 24Q32 15 54 24Q32 32 10 24Z" fill="${color}"/><path d="M10 24Q32 32 54 24Q32 28 10 24Z" fill="${INK}" stroke="none" opacity=".18"/>`;
const cap = (color: string): string =>
  `<path d="M17 26C16 9 48 9 47 26Z" fill="${color}"/><path d="M19 25C19 18 23 15 29 15C25 18 24 21 24 25Z" fill="#fff" stroke="none" opacity=".25"/><path d="M15 26Q32 20 49 26Q50 30 46 29Q32 24 18 29Q14 30 15 26Z" fill="${INK}" stroke="none" opacity=".45"/>`;
const fringe = (hair: string): string => `<path d="M17 32C15 12 49 12 47 32C44 25 39 22 33 22C28 25 21 25 17 32Z" fill="${hair}"/>`;

const LOOKS: Record<string, Look> = {
  cida: {
    sky: '#ffe0a3',
    back: (h) => `<circle cx="32" cy="12" r="8" fill="${h}"/><path d="M15 34C13 12 51 12 49 34C49 42 45 46 42 47H22C19 46 15 42 15 34Z" fill="${h}"/>`,
    face: (h) => `${fringe(h)}<circle cx="17.5" cy="39" r="2" fill="#f5bd45"/><circle cx="46.5" cy="39" r="2" fill="#f5bd45"/>`,
    outfit: '<path d="M24 47L32 56L40 47L43 64H21Z" fill="#fff6e0"/>',
  },
  bento: {
    sky: '#f7c9a0',
    face: (h) => `<path d="M17 33C17 27 19 25 20 24H44C45 25 47 27 47 33L44 29H20Z" fill="${h}"/><path d="M32 38C28 35 24 37 23 41C27 42 30 41 32 39.5C34 41 37 42 41 41C40 37 36 35 32 38Z" fill="${h}"/>`,
    hat: (c) => `<path d="M20 26V17C12 15 15 4 23 7C26 1 38 1 41 7C49 4 52 15 44 17V26Z" fill="${c}"/><path d="M44 26V17C49 15 50 9 46 7C46 13 42 16 38 17V26Z" fill="#d9d3c4"/><path d="M20 22H44V27H20Z" fill="#e8e3d6"/>`,
    outfit: '<path d="M25 47L32 53L39 47L36 58H28Z" fill="#d9534a"/>',
  },
  nico: {
    sky: '#8fdbe0',
    face: (h) => `<path d="M17 33C17 54 47 54 47 33C44 39 39 38 32 38S20 39 17 33Z" fill="${h}"/><path d="M17 33C17 54 47 54 47 33C44 47 34 49 27 47C21 45 18 39 17 33Z" fill="#fff" stroke="none" opacity=".35"/>`,
    hat: straw,
  },
  lia: {
    sky: '#cdeab0',
    back: (h) => `<circle cx="13" cy="36" r="7" fill="${h}"/><circle cx="51" cy="36" r="7" fill="${h}"/><circle cx="18" cy="32" r="2.5" fill="#f5bd45"/><circle cx="46" cy="32" r="2.5" fill="#f5bd45"/>`,
    face: fringe,
  },
  tonho: {
    sky: '#f5dfb8',
    face: (h) => `<path d="M17 32C17 52 47 52 47 32C45 38 41 39 38 38H26C23 39 19 38 17 32Z" fill="${h}"/>`,
    hat: cap,
    outfit: '<path d="M21 48H26V64H21ZM38 48H43V64H38Z" fill="#b9794a"/>',
  },
  rosa: {
    sky: '#f9ccd6',
    back: (h) => `<path d="M15 32C15 14 49 14 49 32C49 44 52 50 49 54H15C12 50 15 44 15 32Z" fill="${h}"/>`,
    face: (h) => `<path d="M17 34C16 26 20 23 24 23H40C44 23 48 26 47 34C44 29 40 27 32 27S20 29 17 34Z" fill="${h}"/>`,
    hat: (c) => `${straw(c)}<circle cx="43" cy="20" r="4" fill="#f08aa0"/><circle cx="43" cy="20" r="1.6" fill="#f5bd45"/>`,
  },
  zeca: {
    sky: '#bfe3f2',
    face: (h) => `<path d="M17 34C16 28 18 25 20 24H44C46 25 48 28 47 34L44 29H20Z" fill="${h}"/>`,
    hat: cap,
    outfit: '<path d="M12 57H52V60H11.5ZM15 52H49L51 54.5H13Z" fill="#fff6e0" stroke="none" opacity=".8"/>',
  },
};

/** Retrato do morador, com as mesmas cores do boneco da vila. */
export function portrait(id: string): string {
  const resident = RESIDENTS.find((r) => r.id === id);
  const look = LOOKS[id];
  if (!resident || !look) return '';
  const hair = hex(resident.hair);
  const smile = id === 'nico' || id === 'tonho' ? 43.5 : 41;
  return `<svg class="portrait" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M0 0H64V64H0Z" fill="${look.sky}"/>
    <g stroke="#4a3326" stroke-width="1.8" stroke-linejoin="round">
    ${look.back?.(hair) ?? ''}
    <path d="M9 64C9 51 20 47 32 47S55 51 55 64Z" fill="${hex(resident.shirt)}"/>${look.outfit ?? ''}
    <path d="M44 64C45 57 43 51 40 48C49 50 55 54 55 64Z" fill="${INK}" stroke="none" opacity=".14"/>
    <path d="M27 42H37V48Q32 52 27 48Z" fill="${SKIN_SHADE}" stroke="none"/>
    <circle cx="32" cy="33" r="15" fill="${SKIN}"/><path d="M41 21A15 15 0 0132 48C42 44 45 32 41 21Z" fill="${SKIN_SHADE}" stroke="none" opacity=".55"/>
    <g fill="#ee8f7c" stroke="none" opacity=".55"><circle cx="22.5" cy="37" r="3"/><circle cx="41.5" cy="37" r="3"/></g>
    ${look.face?.(hair) ?? ''}
    <g fill="${INK}" stroke="none"><circle cx="26.5" cy="33" r="2.1"/><circle cx="37.5" cy="33" r="2.1"/></g><g fill="#fff" stroke="none"><circle cx="25.8" cy="32.3" r=".7"/><circle cx="36.8" cy="32.3" r=".7"/></g>
    <path d="M28 ${smile}Q32 ${smile + 3.5} 36 ${smile}" stroke="${id === 'tonho' ? '#e79a82' : '#a8604a'}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    ${resident.hat === null ? '' : (look.hat?.(hex(resident.hat)) ?? '')}
    </g>
  </svg>`;
}
