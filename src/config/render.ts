export const RENDER = {
  maxPixelRatio: 2,
  shadowMapSize: 3072,
  shadowExtent: 38,
  shadowFar: 120,
  maxDeltaSeconds: 0.05,
  exposure: 1.0,
} as const;

export const LIGHTING = {
  sky: 0xd4efff,
  ground: 0xc9a06c,
  hemisphereIntensity: 1.55,
  sun: 0xffe6bd,
  sunIntensity: 2.3,
  sunPosition: [-14, 26, 16],
} as const;
