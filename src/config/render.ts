/**
 * Níveis de qualidade, do mais bonito ao mais leve.
 * `shadowInterval`: segundos entre atualizações da sombra. `grass`: fração da grama e das flores.
 */
export const QUALITY = {
  alta: { pixelRatio: 2, shadowMapSize: 2048, shadowInterval: 0.03, grass: 1 },
  media: { pixelRatio: 1.5, shadowMapSize: 1536, shadowInterval: 0.03, grass: 0.75 },
  baixa: { pixelRatio: 1, shadowMapSize: 1024, shadowInterval: 0.06, grass: 0.4 },
} as const;

/** Quando descer um nível. Só se desce, nunca se sobe: a imagem não fica mudando. */
export const QUALITY_CHECK = {
  /** Abaixo disto, em `slowWindows` janelas seguidas, desce. */
  minFps: 40,
  windowSeconds: 2,
  slowWindows: 2,
  /** Tempo ignorado no começo e depois de cada mudança. */
  settleSeconds: 3,
  /** Intervalo maior que isto é aba escondida ou travada passageira, não lentidão. */
  maxGapSeconds: 0.5,
  /** Celular com até tantos GB de memória já começa no nível baixo. */
  lowMemoryGb: 3,
  /** Por quantos dias o nível medido vale na próxima visita. */
  rememberDays: 7,
} as const;

export const RENDER = {
  /** Região sombreada, vista do sol: justa na vila, para não gastar mapa com mar aberto. */
  shadowArea: { left: -30, right: 20, bottom: -22, top: 26 },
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
