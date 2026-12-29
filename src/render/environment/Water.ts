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
} from 'three';
import { PALETTE } from '../../config/palette';
import { TERRAIN } from '../../config/world';
import { WAVES, WAVE_FULL_DEPTH } from '../../config/waves';
import { createRandom } from '../../core/random';
import { terrainHeight } from '../../world/terrain';
import type { Entity } from '../../entities/Entity';

const MAP_SIZE = 384;
const SURFACE = {
  from: { u: -30, v: -32 },
  to: { u: 30, v: 18 },
  step: 0.8,
  /** Costa das áreas novas, sem barco nem cais: malha mais larga até aqui. */
  outer: { from: { u: -54, v: -54 }, to: { u: 54, v: 18 }, step: 1.6 },
  /** Distância das linhas da malha para fora da área fina. */
  border: [1.5, 3.5, 6, 9, 12, 15, 18, 22, 28, 40, 80],
};
const NOISE_SIZE = 256;
const glsl = (n: number): string => n.toFixed(4);

/** Assa a altura do terreno em textura: a água sabe onde é rasa e onde fazer espuma. */
function createHeightMap(): DataTexture {
  const data = new Uint16Array(MAP_SIZE * MAP_SIZE);
  const { extent } = TERRAIN;
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const u = ((x + 0.5) / MAP_SIZE) * extent * 2 - extent;
      const v = ((y + 0.5) / MAP_SIZE) * extent * 2 - extent;
      data[y * MAP_SIZE + x] = DataUtils.toHalfFloat(terrainHeight(u, v));
    }
  }
  const texture = new DataTexture(data, MAP_SIZE, MAP_SIZE, RedFormat, HalfFloatType);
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

const waves = /* glsl */ `
  uniform float uTime;
  uniform highp sampler2D uHeight;
  uniform float uExtent;
  varying vec2 vPlane;

  float waves(vec2 p, float depth) {
    float h = 0.0;
    ${waveSum}
    return h * smoothstep(0.0, ${glsl(WAVE_FULL_DEPTH)}, depth);
  }
`;

const vertexShader = /* glsl */ `
  ${waves}

  void main() {
    vec3 pos = position;
    vPlane = pos.xz;
    float ground = texture2D(uHeight, pos.xz / (2.0 * uExtent) + 0.5).r;
    pos.y += waves(pos.xz, -ground);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${waves}
  uniform sampler2D uNoise;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return texture2D(uNoise, (i + f + 0.5) / ${glsl(NOISE_SIZE)}).r;
  }

  void main() {
    vec2 uv = vPlane / (2.0 * uExtent) + 0.5;
    float inside = step(abs(uv.x - 0.5), 0.5) * step(abs(uv.y - 0.5), 0.5);
    float depth = mix(3.0, -texture2D(uHeight, uv).r, inside);

    vec3 color = mix(uShallow, uDeep, smoothstep(0.05, 1.5, depth));
    color *= 1.0 + waves(vPlane, depth) * 0.9;

    // Reflexos cartunizados: manchas claras que deslizam.
    float n = noise(vPlane * vec2(0.55, 1.5) + vec2(uTime * 0.22, uTime * 0.12));
    float m = noise(vPlane * vec2(0.8, 1.9) - vec2(uTime * 0.17, -uTime * 0.08));
    color = mix(color, uFoam, smoothstep(0.80, 0.90, n * 0.55 + m * 0.5) * 0.35);

    // Espuma na costa e anéis que chegam à praia.
    float wobble = noise(vPlane * 2.2 + uTime * 0.4) * 0.07;
    float edge = 1.0 - smoothstep(0.07, 0.11, depth + wobble - 0.05);
    float band = sin(depth * 22.0 + uTime * 2.0);
    float rings = smoothstep(0.86, 0.95, band) * (1.0 - smoothstep(0.15, 0.48, depth));
    float foam = max(edge, rings * 0.75 * smoothstep(0.3, 0.6, noise(vPlane * 0.9 - uTime * 0.15)));
    color = mix(color, uFoam, foam);

    float alpha = max(mix(0.45, 0.96, smoothstep(0.0, 1.1, depth)), foam);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createWater(): Entity {
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: createHeightMap() },
      uNoise: { value: createNoise() },
      uExtent: { value: TERRAIN.extent },
      uShallow: { value: new Color(PALETTE.water.shallow) },
      uDeep: { value: new Color(PALETTE.water.deep) },
      uFoam: { value: new Color(PALETTE.water.foam) },
    },
  });
  const mesh = new Mesh(createSurface(), material);
  // Cobre o horizonte inteiro: nunca sai da tela.
  mesh.frustumCulled = false;
  mesh.name = 'water';
  return {
    object: mesh,
    update: (_dt, time) => {
      material.uniforms.uTime!.value = time;
    },
  };
}
