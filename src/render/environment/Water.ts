import {
  Color,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { PALETTE } from '../../config/palette';
import { TERRAIN } from '../../config/world';
import { WAVES, WAVE_FULL_DEPTH } from '../../config/waves';
import { createRandom } from '../../core/random';
import { terrainHeight } from '../../world/terrain';
import type { Entity } from '../../entities/Entity';

const MAP_SIZE = 480;
const SPOT_MAP_SIZE = 224;
const SURFACE = {
  from: { u: -30, v: -32 },
  to: { u: 30, v: 18 },
  step: 0.8,
  /** Costa das áreas novas, sem barco nem cais: malha mais larga até aqui. */
  outer: { from: { u: -66, v: -62 }, to: { u: 66, v: 18 }, step: 2 },
  /** Distância das linhas da malha para fora da área fina. */
  border: [1.5, 3.5, 6, 9, 12, 15, 18, 22, 28, 40, 80],
};
const NOISE_SIZE = 256;
/** Meio da malha fina, que acompanha o lugar de pesca. */
const FINE_CENTER = { u: (SURFACE.from.u + SURFACE.to.u) / 2, v: (SURFACE.from.v + SURFACE.to.v) / 2 };
const glsl = (n: number): string => n.toFixed(4);

/** Ondulação larga de alto-mar, somada às ondas comuns. */
export interface Swell {
  dirU: number;
  dirV: number;
  amplitude: number;
  frequency: number;
  speed: number;
}

export const swellHeight = (s: Swell, u: number, v: number, time: number): number =>
  s.amplitude * Math.sin((u * s.dirU + v * s.dirV) * s.frequency + time * s.speed);

/** A água de um lugar longe da ilha. */
export interface WaterLook {
  center: { u: number; v: number };
  /** Metade do lado da região com fundo próprio; dali para fora é tudo fundo. */
  extent: number;
  /** Altura do fundo a partir do centro. */
  floor(x: number, z: number): number;
  shallow: number;
  deep: number;
  foam: number;
  /** Profundidade em que a cor chega à funda e em que o fundo some. */
  fade: readonly [color: number, floor: number];
  /** Opacidade no raso e no fundo. */
  opacity: readonly [shallow: number, deep: number];
  /** Força da rede de luz no fundo claro e das manchas de reflexo. */
  caustics: number;
  glints: number;
  swell?: Swell;
}

/** Assa a altura do fundo em textura: a água sabe onde é rasa e onde fazer espuma. */
function createHeightMap(size: number, extent: number, height: (u: number, v: number) => number): DataTexture {
  const data = new Uint16Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * extent * 2 - extent;
      const v = ((y + 0.5) / size) * extent * 2 - extent;
      data[y * size + x] = DataUtils.toHalfFloat(height(u, v));
    }
  }
  const texture = new DataTexture(data, size, size, RedFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Um sorteio por célula. Ler da textura sai bem mais barato que sortear no shader, a cada pixel. */
function createNoise(): DataTexture {
  const random = createRandom(5);
  const texture = new DataTexture(Uint8Array.from({ length: NOISE_SIZE ** 2 }, () => random() * 256), NOISE_SIZE, NOISE_SIZE, RedFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Malha fina em volta da ilha, onde a onda encosta em barco, cais e pedras, e larga em alto-mar.
 * A cor das ondas é calculada por pixel, então a malha larga não aparece.
 */
function createSurface(): PlaneGeometry {
  const { from, to, step, outer, border } = SURFACE;
  const line = (a: number, b: number, size: number): number[] => {
    const cells = Math.ceil((b - a) / size);
    return Array.from({ length: cells + 1 }, (_, i) => a + (i * (b - a)) / cells);
  };
  const axis = (a: number, from: number, to: number, b: number): number[] => {
    const inner = [...line(a, from, outer.step).slice(0, -1), ...line(from, to, step), ...line(to, b, outer.step).slice(1)];
    return [...border.map((d) => a - d).reverse(), ...inner, ...border.map((d) => b + d)];
  };
  const us = axis(outer.from.u, from.u, to.u, outer.to.u);
  const vs = axis(outer.from.v, from.v, to.v, outer.to.v);
  const geometry = new PlaneGeometry(1, 1, us.length - 1, vs.length - 1);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) position.setXYZ(i, us[i % us.length]!, 0, vs[Math.floor(i / us.length)]!);
  return geometry;
}

const waveSum = WAVES.map(
  (w) =>
    `h += ${glsl(w.amplitude)} * sin((p.x * ${glsl(w.dirU)} + p.y * ${glsl(w.dirV)}) * ${glsl(w.frequency)} + uTime * ${glsl(w.speed)});`,
).join('\n');

/** `SPOT` liga o que só existe nos lugares longe da ilha; a vila usa a versão sem nada disso. */
const waves = /* glsl */ `
  uniform float uTime;
  uniform highp sampler2D uHeight;
  uniform float uExtent;
  varying vec2 vPlane;
  #ifdef SPOT
    uniform vec2 uCenter;
    uniform vec4 uSwell;
    uniform float uSwellSpeed;
    #define FROM_CENTER(p) ((p) - uCenter)
  #else
    #define FROM_CENTER(p) (p)
  #endif

  float waves(vec2 p, float depth) {
    float h = 0.0;
    ${waveSum}
    #ifdef SPOT
      h += uSwell.z * sin(dot(p, uSwell.xy) * uSwell.w + uTime * uSwellSpeed);
    #endif
    return h * smoothstep(0.0, ${glsl(WAVE_FULL_DEPTH)}, depth);
  }
`;

const vertexShader = /* glsl */ `
  ${waves}
  #ifdef SPOT
    uniform vec2 uShift;
  #endif

  void main() {
    vec3 pos = position;
    vPlane = pos.xz;
    #ifdef SPOT
      vPlane += uShift;
    #endif
    float ground = texture2D(uHeight, FROM_CENTER(vPlane) / (2.0 * uExtent) + 0.5).r;
    pos.y += waves(vPlane, -ground);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${waves}
  uniform sampler2D uNoise;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  uniform vec3 uEye;
  uniform vec3 uHaze;
  #ifdef SPOT
    uniform vec4 uClear;
    uniform vec2 uLight;
    #define COLOR_FADE uClear.x
    #define FLOOR_FADE uClear.y
    #define SHALLOW_ALPHA uClear.z
    #define DEEP_ALPHA uClear.w
    #define GLINTS uLight.y
    #define ABYSS 6.0
  #else
    #define COLOR_FADE 1.5
    #define FLOOR_FADE 1.1
    #define SHALLOW_ALPHA 0.45
    #define DEEP_ALPHA 0.96
    #define GLINTS 0.35
    #define ABYSS 3.0
  #endif

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return texture2D(uNoise, (i + f + 0.5) / ${glsl(NOISE_SIZE)}).r;
  }

  void main() {
    vec2 uv = FROM_CENTER(vPlane) / (2.0 * uExtent) + 0.5;
    float inside = step(abs(uv.x - 0.5), 0.5) * step(abs(uv.y - 0.5), 0.5);
    float depth = mix(ABYSS, -texture2D(uHeight, uv).r, inside);

    vec3 color = mix(uShallow, uDeep, smoothstep(0.05, COLOR_FADE, depth));
    color *= 1.0 + waves(vPlane, depth) * 0.9;

    // Reflexos cartunizados: manchas claras que deslizam.
    float n = noise(vPlane * vec2(0.55, 1.5) + vec2(uTime * 0.22, uTime * 0.12));
    float m = noise(vPlane * vec2(0.8, 1.9) - vec2(uTime * 0.17, -uTime * 0.08));
    float glint = smoothstep(0.80, 0.90, n * 0.55 + m * 0.5);
    if (uEye.z > 0.0) {
      // De perto, as manchas largas viram fantasmas: entram brilhos miúdos e marolas.
      vec2 p = vPlane * 3.4;
      float fine = noise(p * vec2(0.6, 1.3) + vec2(uTime * 0.5, uTime * 0.24)) * 0.55 + noise(p * vec2(0.9, 1.7) - vec2(uTime * 0.38, -uTime * 0.2)) * 0.5;
      float chop = noise(vPlane * vec2(1.3, 2.2) + vec2(uTime * 0.45, -uTime * 0.3)) + noise(vPlane * vec2(2.9, 3.6) - uTime * 0.6) * 0.5;
      color *= 1.0 + (chop - 0.75) * 0.16 * uEye.z;
      glint = mix(glint, smoothstep(0.84, 0.93, fine) * 0.8, uEye.z);
    }
    color = mix(color, uFoam, glint * GLINTS);

    float alpha = mix(SHALLOW_ALPHA, DEEP_ALPHA, smoothstep(0.0, FLOOR_FADE, depth));
    #ifdef SPOT
      // Renda de espuma na crista das ondas largas.
      if (uSwell.z > 0.0) {
        float crest = sin(dot(vPlane, uSwell.xy) * uSwell.w + uTime * uSwellSpeed);
        float lace = noise(vPlane * vec2(0.5, 2.4) + uTime * 0.1) * 0.6 + noise(vPlane * vec2(1.7, 5.0) - uTime * 0.14) * 0.4;
        color = mix(color, uFoam, smoothstep(0.6, 1.0, crest) * smoothstep(0.56, 0.7, lace) * 0.6);
      }
      // Rede de luz do sol no fundo claro.
      if (uLight.x > 0.0) {
        vec2 bend = vec2(noise(vPlane * 0.9 + uTime * 0.16), noise(vPlane * 0.9 + 31.0 - uTime * 0.13));
        float net = abs(noise(vPlane * 1.35 + bend * 1.9) - 0.5);
        float light = (1.0 - smoothstep(0.0, 0.11, net)) * uLight.x * (1.0 - smoothstep(0.6, 1.0, depth / COLOR_FADE));
        color = mix(color, uFoam, light);
        alpha = max(alpha, light);
      }
    #endif

    // Espuma na costa e anéis que chegam à praia.
    float wobble = noise(vPlane * 2.2 + uTime * 0.4) * 0.07;
    float edge = 1.0 - smoothstep(0.07, 0.11, depth + wobble - 0.05);
    float band = sin(depth * 22.0 + uTime * 2.0);
    float rings = smoothstep(0.86, 0.95, band) * (1.0 - smoothstep(0.15, 0.48, depth));
    float foam = max(edge, rings * 0.75 * smoothstep(0.3, 0.6, noise(vPlane * 0.9 - uTime * 0.15)));
    color = mix(color, uFoam, foam);
    alpha = max(alpha, foam);

    // Em primeira pessoa, a água some no horizonte.
    float far = smoothstep(14.0, 120.0, distance(vPlane, uEye.xy)) * uEye.z;
    color = mix(color, uHaze, far);

    // O fundo do lugar tem borda: ela some antes, debaixo de uma água que fica opaca ao longe.
    // Na descida da câmera, o limite vem de longe para perto.
    float veil = smoothstep(mix(13.0, 3.8, uEye.z), mix(19.0, 7.0, uEye.z), distance(vPlane, uEye.xy)) * smoothstep(0.0, 0.2, uEye.z);
    gl_FragColor = vec4(color, max(alpha, veil));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface WaterEntity extends Entity {
  /** Leva a água para um lugar longe da ilha, com a cor e o fundo dele; null traz de volta à vila. */
  setLook(look: WaterLook | null): void;
  /** Olhos de quem pesca, a cor do horizonte e quanto a vista já é em primeira pessoa (0 a 1). */
  setEye(u: number, v: number, haze: number, blend: number): void;
}

export function createWater(): WaterEntity {
  const uTime = { value: 0 };
  const uNoise = { value: createNoise() };
  const uEye = { value: new Vector3() };
  const uHaze = { value: new Color() };
  const village = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: {
      uTime,
      uEye,
      uHaze,
      uHeight: { value: createHeightMap(MAP_SIZE, TERRAIN.extent, terrainHeight) },
      uNoise,
      uExtent: { value: TERRAIN.extent },
      uShallow: { value: new Color(PALETTE.water.shallow) },
      uDeep: { value: new Color(PALETTE.water.deep) },
      uFoam: { value: new Color(PALETTE.water.foam) },
    },
  });
  const mesh: Mesh<PlaneGeometry, ShaderMaterial> = new Mesh(createSurface(), village);
  // Cobre o horizonte inteiro: nunca sai da tela.
  mesh.frustumCulled = false;
  mesh.name = 'water';

  // Montado na primeira viagem e reaproveitado nas outras, só com valores novos.
  let spot: ShaderMaterial | undefined;
  const travel = (look: WaterLook): ShaderMaterial => {
    const { center, swell } = look;
    const values: Record<string, unknown> = {
      uHeight: createHeightMap(SPOT_MAP_SIZE, look.extent, (x, z) => look.floor(x, z)),
      uExtent: look.extent,
      uShallow: new Color(look.shallow),
      uDeep: new Color(look.deep),
      uFoam: new Color(look.foam),
      uCenter: new Vector2(center.u, center.v),
      uShift: new Vector2(center.u - FINE_CENTER.u, center.v - FINE_CENTER.v),
      uClear: new Vector4(...look.fade, ...look.opacity),
      uLight: new Vector2(look.caustics, look.glints),
      uSwell: swell ? new Vector4(swell.dirU, swell.dirV, swell.amplitude, swell.frequency) : new Vector4(),
      uSwellSpeed: swell?.speed ?? 0,
    };
    spot ??= new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      defines: { SPOT: '' },
      uniforms: { uTime, uNoise, uEye, uHaze, ...Object.fromEntries(Object.keys(values).map((name) => [name, { value: null }])) },
    });
    (spot.uniforms.uHeight!.value as DataTexture | null)?.dispose();
    for (const [name, value] of Object.entries(values)) spot.uniforms[name]!.value = value;
    return spot;
  };
  return {
    object: mesh,
    setLook(look) {
      mesh.material = look ? travel(look) : village;
      // A malha inteira vai junto: o lugar ganha a parte fina e o horizonte.
      mesh.position.set(look ? look.center.u - FINE_CENTER.u : 0, 0, look ? look.center.v - FINE_CENTER.v : 0);
      // Manchas, névoa e brilhos do lugar são desenhados por cima da água.
      mesh.renderOrder = look ? -1 : 0;
    },
    setEye(u, v, haze, blend) {
      uEye.value.set(u, v, blend);
      uHaze.value.setHex(haze);
      // O peixe passa por baixo da superfície e precisa aparecer através dela.
      mesh.material.depthWrite = blend === 0;
    },
    update: (_dt, time) => {
      uTime.value = time;
    },
  };
}
