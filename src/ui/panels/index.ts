import { BAG_PANEL } from './bag';
import { BUILD_PANEL } from './build';
import type { ToolbarPanel } from './common';
import { FISHING_PANEL } from './fishing';
import { GARDEN_PANEL } from './garden';
import { GOALS_PANEL } from './goals';
import { MARKET_PANEL } from './market';

export { areaPanel } from './areas';
export { buildingArt, buildingName, buildingPanel } from './building';
export type { Panel, PanelContext } from './common';
export { friendPanel, hearts } from './friends';
export { placePanel } from './places';

export const PANELS: readonly ToolbarPanel[] = [BUILD_PANEL, BAG_PANEL, GARDEN_PANEL, MARKET_PANEL, FISHING_PANEL, GOALS_PANEL];
