/** Ondas senoidais. Usadas tanto pelo shader da água quanto pela física visual do barco. */
export const WAVES = [
  { dirU: 0.25, dirV: 1.0, amplitude: 0.075, frequency: 0.75, speed: 1.3 },
  { dirU: 1.0, dirV: 0.35, amplitude: 0.045, frequency: 1.25, speed: 1.7 },
  { dirU: -0.6, dirV: 0.8, amplitude: 0.025, frequency: 2.3, speed: 2.4 },
] as const;

/** Profundidade a partir da qual as ondas atingem amplitude total. */
export const WAVE_FULL_DEPTH = 1.4;
