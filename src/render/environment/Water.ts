import {
  Color,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
} from 'three';
import { PALETTE } from '../../config/palette';
import { TERRAIN } from '../../config/world';
import { WAVES, WAVE_FULL_DEPTH } from '../../config/waves';
import { terrainHeight } from '../../world/terrain';
import type { Entity } from '../../entities/Entity';

const MAP_SIZE = 256;
const PLANE_SIZE = 220;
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

const waveSum = WAVES.map(
  (w) =>
    `h += ${glsl(w.amplitude)} * sin((p.x * ${glsl(w.dirU)} + p.y * ${glsl(w.dirV)}) * ${glsl(w.frequency)} + uTime * ${glsl(w.speed)});`,
).join('\n');

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uHeight;
  uniform float uExtent;
  varying vec2 vPlane;
  varying float vWave;

  float waves(vec2 p) {
    float h = 0.0;
    ${waveSum}
    return h;
  }

  void main() {
    vec3 pos = position;
    vPlane = pos.xz;
    float ground = texture2D(uHeight, pos.xz / (2.0 * uExtent) + 0.5).r;
    vWave = waves(pos.xz) * smoothstep(0.0, ${glsl(WAVE_FULL_DEPTH)}, -ground);
    pos.y += vWave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uHeight;
  uniform float uExtent;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  varying vec2 vPlane;
  varying float vWave;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec2 uv = vPlane / (2.0 * uExtent) + 0.5;
    float inside = step(abs(uv.x - 0.5), 0.5) * step(abs(uv.y - 0.5), 0.5);
    float depth = mix(3.0, -texture2D(uHeight, uv).r, inside);

    vec3 color = mix(uShallow, uDeep, smoothstep(0.05, 1.5, depth));
    color *= 1.0 + vWave * 0.9;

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
  const geometry = new PlaneGeometry(PLANE_SIZE, PLANE_SIZE, 300, 300);
  geometry.rotateX(-Math.PI / 2);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: createHeightMap() },
      uExtent: { value: TERRAIN.extent },
      uShallow: { value: new Color(PALETTE.water.shallow) },
      uDeep: { value: new Color(PALETTE.water.deep) },
      uFoam: { value: new Color(PALETTE.water.foam) },
    },
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'water';
  return {
    object: mesh,
    update: (_dt, time) => {
      material.uniforms.uTime!.value = time;
    },
  };
}
