import type { BuildingId } from '../data/buildings';

/** Miniatura de cada prédio, com as cores do modelo 3D. */
const house = (roof: string, wall: string, door: string, extra = ''): string =>
  `<path d="M8 21H40V41H8Z" fill="${wall}"/><path d="M3 23L13 9H35L45 23Z" fill="${roof}"/><path d="M3 23H45" stroke="#4a3326" stroke-opacity=".25" stroke-width="2"/><path d="M13 41V29H21V41Z" fill="${door}"/>${extra}`;

const WINDOW = '<path d="M27 28H35V34H27Z" fill="#9fd8e8" stroke="#7a4b32" stroke-width="1.5"/>';

const DRAWINGS: Record<BuildingId, string> = {
  market:
    '<path d="M9 20V41M39 20V41" stroke="#7a4b32" stroke-width="3"/><path d="M6 30H42V40H6Z" fill="#b9794a"/><g fill="#8fb6c9"><ellipse cx="14" cy="28" rx="4.5" ry="2.5"/><ellipse cx="34" cy="28" rx="4.5" ry="2.5"/></g><ellipse cx="24" cy="28" rx="4.5" ry="2.5" fill="#f08aa0"/><path d="M9 8H39L45 21H3Z" fill="#2f9c95"/><path d="M9 8H16.5L13 21H3ZM24 8H31.5L35 21H24Z" fill="#4b86c5"/>',
  warehouse: '<path d="M8 21H40V41H8Z" fill="#d9534a"/><path d="M3 23L13 9H35L45 23Z" fill="#7a4b32"/><path d="M16 27H32V41H16Z" fill="#b9794a"/><path d="M16 27L32 41M32 27L16 41" stroke="#fff3d6" stroke-width="2"/>',
  fishmonger: house('#2f9c95', '#faf8f2', '#4b86c5', '<path d="M25 33C28 28 34 28 36 33L40 30V36L36 33C34 38 28 38 25 33Z" fill="#f08aa0"/>'),
  smokehouse: house('#4b5158', '#a9a7a2', '#7a4b32', `<path d="M31 5H37V12H31Z" fill="#85847f"/><path d="M34 3Q38 1 41 3" stroke="#a9a7a2" stroke-width="2.5" stroke-linecap="round" fill="none"/>${WINDOW}`),
  cottage: house('#3f8a5a', '#f6e3bd', '#7a4b32', WINDOW),
  oysters:
    '<path d="M4 26H44V40H4Z" fill="#a9a7a2"/><path d="M7 29H41V37H7Z" fill="#9fd8e8"/><path d="M8 14V38M40 14V38" stroke="#7a4b32" stroke-width="3" stroke-linecap="round"/><path d="M8 17H40" stroke="#b9794a" stroke-width="2"/><g fill="#85847f"><ellipse cx="16" cy="24" rx="4" ry="5"/><ellipse cx="32" cy="24" rx="4" ry="5"/></g><ellipse cx="24" cy="24" rx="4.5" ry="5.5" fill="#e9cf9f"/><circle cx="24" cy="25" r="2" fill="#faf8f2"/>',
  inn: '<path d="M9 17H39V42H9Z" fill="#f5bd45"/><path d="M4 18L13 6H35L44 18Z" fill="#d9644a"/><path d="M20 42V32H28V42Z" fill="#2f9c95"/><path d="M7 28H41" stroke="#faf8f2" stroke-width="2.5"/><g fill="#9fd8e8"><path d="M12 20H18V25H12ZM21 20H27V25H21ZM30 20H36V25H30ZM12 32H17V37H12ZM31 32H36V37H31Z"/></g>',
};

export const buildingIcon = (id: BuildingId): string =>
  `<svg class="building-icon" viewBox="0 0 48 48" aria-hidden="true">${DRAWINGS[id]}</svg>`;
