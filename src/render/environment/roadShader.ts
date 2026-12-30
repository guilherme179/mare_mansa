import type { DataTexture, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three';

/** Alcance das medidas guardadas no mapa das ruas, em unidades da vila. */
export const ROAD_MAP = { edge: 2, center: 3 } as const;

const declarations = /* glsl */ `
  varying vec2 vGround;
  uniform sampler2D uRoads;
  uniform float uRoadLevel;

  float roadHash(vec2 p) {
    p = fract(p * vec2(0.1031, 0.1137));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x * 7.13);
  }

  float roadNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), f.x), mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + 1.0), f.x), f.y);
  }

  /** Pedras encaixadas. Devolve o meio da pedra e a distância até a junta. */
  vec3 roadStones(vec2 p) {
    vec2 cell = floor(p);
    float first = 9.0;
    float second = 9.0;
    vec2 middle = p;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 c = cell + vec2(float(x), float(y));
        vec2 at = c + 0.5 + (vec2(roadHash(c), roadHash(c + 17.3)) - 0.5) * 0.62;
        float d = distance(p, at);
        if (d < first) { second = first; first = d; middle = at; } else if (d < second) second = d;
      }
    }
    return vec3(middle, second - first);
  }
`;

/** Pinta a rua por cima do chão: nítida em qualquer zoom, porque a beira vem de distâncias e não de pixels. */
const paint = /* glsl */ `
  {
    vec3 road = texture2D(uRoads, vMapUv).rgb;
    float edge = (road.r - 0.5) * 2.0 * ${ROAD_MAP.edge.toFixed(1)};
    if (edge > -0.7) {
      vec2 p = vGround;
      float wide = smoothstep(0.3, 0.37, road.b);
      float middle = road.g * ${ROAD_MAP.center.toFixed(1)};
      // De longe as pedrinhas somem na média, em vez de cintilar.
      float grain = 1.0 - smoothstep(0.05, 0.16, fwidth(p.x) + fwidth(p.y));
      float large = roadNoise(p * 0.8);
      float small = roadNoise(p * 4.5);
      vec3 color;
      float mask;

      if (uRoadLevel < 1.5) {
        // Terra batida: beira irregular, dois sulcos de carroça e cascalho solto.
        float rough = edge + (roadNoise(p * 1.5 + 7.0) - 0.5) * 0.3 + (small - 0.5) * 0.14;
        mask = smoothstep(-0.05, 0.06, rough);
        color = mix(vec3(0.50, 0.27, 0.115), vec3(0.62, 0.37, 0.17), large);
        color *= 0.95 + 0.1 * small;
        color *= 1.0 - 0.17 * wide * (1.0 - smoothstep(0.08, 0.2, abs(middle - 0.5) + (small - 0.5) * 0.1));
        color = mix(color, vec3(0.70, 0.46, 0.23), wide * 0.35 * (1.0 - smoothstep(0.05, 0.28, middle)));
        vec3 stone = roadStones(p * 3.4);
        float loose = step(0.93, roadHash(stone.xy * 5.1)) * smoothstep(0.42, 0.52, stone.z) * grain;
        color = mix(color, vec3(0.74, 0.58, 0.40), loose * 0.6);
        color *= mix(0.78, 1.0, smoothstep(0.0, 0.3, rough));
      } else {
        // Calçada de beira, igual nos três pisos de cima.
        float curbWidth = 0.26;
        vec3 curb = roadStones(p * 2.9);
        float curbGap = smoothstep(0.05, 0.16, curb.z);
        vec3 curbColor = mix(vec3(0.36, 0.33, 0.29), mix(vec3(0.60, 0.57, 0.50), vec3(0.74, 0.70, 0.62), roadHash(curb.xy * 3.7)), mix(0.85, curbGap, grain));
        mask = smoothstep(-0.05, 0.02, edge);
        if (uRoadLevel < 2.5) {
          color = mix(vec3(0.60, 0.47, 0.31), vec3(0.70, 0.58, 0.41), large);
          vec3 gravel = roadStones(p * 6.5);
          color *= 1.0 + (mix(0.9, 1.12, roadHash(gravel.xy * 2.9)) * mix(0.8, 1.04, smoothstep(0.02, 0.4, gravel.z)) - 1.0) * grain;
        } else if (uRoadLevel < 3.5) {
          vec3 cobble = roadStones(p * vec2(2.2, 2.7));
          vec3 tone = mix(vec3(0.44, 0.40, 0.36), vec3(0.64, 0.58, 0.50), roadHash(cobble.xy * 4.3));
          color = mix(vec3(0.27, 0.23, 0.19), tone * (0.94 + 0.12 * smoothstep(0.1, 0.6, cobble.z)), mix(0.86, smoothstep(0.05, 0.17, cobble.z), grain));
          color *= 0.94 + 0.12 * large;
        } else {
          // Calçadão: mosaico português com ondas do mar.
          vec3 tile = roadStones(p * 5.6);
          vec2 at = mix(p, tile.xy / 5.6, grain);
          float wave = sin((at.y + 0.3 * sin(at.x * 1.7)) * 4.4);
          vec3 tone = mix(vec3(0.80, 0.75, 0.65), vec3(0.23, 0.29, 0.33), smoothstep(0.25, 0.4, wave));
          tone *= 0.93 + 0.14 * roadHash(tile.xy * 3.1);
          color = mix(tone * 0.72, tone, mix(0.9, smoothstep(0.04, 0.16, tile.z), grain));
        }
        color = mix(curbColor, color, smoothstep(curbWidth - 0.03, curbWidth + 0.02, edge));
        color *= mix(0.72, 1.0, smoothstep(0.0, 0.07, abs(edge - curbWidth)));
      }
      // Um pouco de sombra na grama encostada na rua.
      diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(-0.5, 0.0, edge) * (1.0 - mask);
      diffuseColor.rgb = mix(diffuseColor.rgb, color, mask);
    }
  }
`;

/** Ensina o material do chão a desenhar as ruas. */
export function drawRoads(material: MeshStandardMaterial, roads: DataTexture, level: { value: number }): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uRoads = { value: roads };
    shader.uniforms.uRoadLevel = level;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${declarations}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${paint}`);
  };
}
