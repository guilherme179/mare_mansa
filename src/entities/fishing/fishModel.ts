import { BufferAttribute, BufferGeometry, Color, DoubleSide, MathUtils, Mesh, MeshStandardMaterial, Shape, ShapeGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FishPattern, Mark } from '../../data/fishPatterns';
import { ShapeBuilder } from '../../render/ShapeBuilder';

const [RINGS, SIDES] = [22, 14];
/** Do focinho (z = 0.5) à raiz do rabo; o que sobra é a nadadeira. */
const TRUNK = 0.84;
const zOf = (t: number): number => 0.5 - t * TRUNK;

/** Mede o corpo em qualquer ponto, com curva suave entre as medidas do molde. */
function profile(body: FishPattern['body'], t: number): [up: number, down: number, side: number] {
  let i = 0;
  while (i < body.length - 2 && t > body[i + 1]![0]) i++;
  const [a, b] = [body[i]!, body[i + 1]!];
  const k = MathUtils.smoothstep(t, a[0], b[0]);
  return [1, 2, 3].map((n) => MathUtils.lerp(a[n]!, b[n]!, k)) as [number, number, number];
}

function paint(marks: readonly Mark[], t: number, s: number, angle: number, color: Color, other: Color): void {
  for (const mark of marks) {
    other.setHex(mark.color);
    if (mark.kind === 'bars') {
      const near = Math.min(...mark.at.map((at) => Math.abs(t - at)));
      color.lerp(other, (1 - MathUtils.smoothstep(near, mark.width * 0.6, mark.width * 1.2)) * (1 - MathUtils.smoothstep(s, 0.6, 0.85)));
    } else if (mark.kind === 'stripe') {
      color.lerp(other, 1 - MathUtils.smoothstep(Math.abs(s - mark.at), mark.width * 0.5, mark.width * 1.5));
    } else {
      const wave = Math.sin((t / mark.size) * 3 + Math.sin(angle * 3) * 2) * Math.cos(angle * (0.5 / mark.size) + t * 9);
      color.lerp(other, MathUtils.smoothstep(wave, 0.35, 0.6) * (1 - MathUtils.smoothstep(s, 0.62, 0.85)));
    }
  }
}

function trunk(pattern: FishPattern): BufferGeometry {
  const { body, back, belly, bellyFrom = 0.55, marks = [] } = pattern;
  const [position, colors, index]: [number[], number[], number[]] = [[], [], []];
  const [color, other, light] = [new Color(), new Color(), new Color(belly)];
  for (let r = 0; r <= RINGS; r++) {
    // Mais anéis perto da cabeça, onde a curva é mais fechada.
    const t = (r / RINGS) ** 1.25;
    const [up, down, side] = profile(body, t);
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      const s = (1 - Math.cos(a)) / 2;
      position.push(Math.sin(a) * side, Math.cos(a) * (Math.cos(a) > 0 ? up : down), zOf(t));
      color.setHex(back).lerp(light, MathUtils.smoothstep(s, bellyFrom - 0.16, bellyFrom + 0.16));
      paint(marks, t, s, a, color, other);
      colors.push(color.r, color.g, color.b);
      const next = r * SIDES + ((i + 1) % SIDES);
      const at = r * SIDES + i;
      if (r < RINGS) index.push(at, at + SIDES, next, next, at + SIDES, next + SIDES);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Lâmina no meio do corpo, a partir do contorno [z, y]. */
function blade(outline: readonly (readonly [number, number])[]): BufferGeometry {
  const shape = new Shape();
  outline.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  return new ShapeGeometry(shape).rotateY(-Math.PI / 2);
}

const TAILS = {
  forked: [[0, 0.045], [-0.17, 0.17], [-0.1, 0], [-0.17, -0.17], [0, -0.045]],
  round: [[0, 0.05], [-0.09, 0.11], [-0.15, 0.08], [-0.17, 0], [-0.15, -0.08], [-0.09, -0.11], [0, -0.05]],
  moon: [[0, 0.02], [-0.09, 0.1], [-0.17, 0.23], [-0.115, 0.08], [-0.095, 0], [-0.115, -0.08], [-0.17, -0.23], [-0.09, -0.1], [0, -0.02]],
} as const;

/** Uma malha por molde, com focinho em +z, comprimento 1 e origem no meio do corpo. */
export function fishGeometry(pattern: FishPattern): BufferGeometry {
  const { body, fin, tail, tailSize = 1, dorsal, anal, pectoral = 0, extra } = pattern;
  const b = new ShapeBuilder();
  if (tail !== 'none' && tail !== 'whip') {
    const [root] = profile(body, 1);
    b.add(blade(TAILS[tail].map(([z, y]) => [zOf(1) + 0.012 + z * tailSize, Math.abs(y) < 0.06 && y !== 0 ? Math.sign(y) * root * 0.95 : y * tailSize])), fin);
  }
  if (tail === 'whip') b.cylinder(0.004, 0.012, 0.5, fin, { at: [0, 0, zOf(1) - 0.24], rot: [-Math.PI / 2, 0, 0] }, 5);
  // A raiz da barbatana entra um pouco no corpo, para não sobrar fresta.
  const ridge = (points: readonly (readonly [number, number])[], side: 1 | -1): void => {
    const edge = (t: number): number => profile(body, t)[side > 0 ? 0 : 1];
    b.add(blade([...points.map(([t, h]) => [zOf(t), side * (edge(t) * 0.92 + h)] as const), ...[...points].reverse().map(([t]) => [zOf(t), side * edge(t) * 0.7] as const)]), fin);
  };
  if (dorsal) ridge(dorsal, 1);
  if (anal) ridge(anal, -1);
  if (pectoral) {
    const [, , side] = profile(body, 0.27);
    for (const x of [-1, 1]) {
      b.add(blade([[0, 0.02], [-pectoral * 0.55, pectoral * 0.32], [-pectoral, 0.01], [-pectoral * 0.6, -pectoral * 0.3]]), fin, {
        at: [x * side * 0.86, -0.02, zOf(0.27)], rot: [0.25, x * -0.75, x * (pectoral > 0.3 ? 1.25 : 0.5)],
      });
    }
  }
  const [eyeUp, , eyeSide] = profile(body, 0.12);
  const flat = eyeSide > eyeUp * 2;
  for (const x of [-1, 1]) {
    const at: [number, number, number] = flat ? [x * eyeSide * 0.45, eyeUp * 0.95, zOf(0.13)] : [x * eyeSide * 0.86, eyeUp * 0.42, zOf(0.12)];
    b.sphere(0.026, 0xfdfbf0, { at });
    b.sphere(0.017, 0x20242c, { at: [at[0] + (flat ? 0 : x * 0.014), at[1] + (flat ? 0.014 : 0.002), at[2] + 0.006] });
  }
  if (extra === 'bill') b.cone(0.016, 0.3, 0x2c4a86, { at: [0, 0.004, 0.63], rot: [Math.PI / 2, 0, 0] }, 6);
  if (extra === 'crown') {
    for (const [z, h] of [[0.33, 0.09], [0.29, 0.12], [0.25, 0.09]] as const) b.cone(0.02, h, 0xfff0a0, { at: [0, profile(body, (0.5 - z) / TRUNK)[0] + h * 0.35, z] }, 5);
  }
  if (extra === 'lure') {
    b.cylinder(0.007, 0.011, 0.24, 0x6d5a8c, { at: [0, 0.27, 0.4], rot: [0.55, 0, 0] }, 5);
    b.cylinder(0.005, 0.007, 0.14, 0x6d5a8c, { at: [0, 0.355, 0.5], rot: [1.6, 0, 0] }, 5);
    b.sphere(0.042, 0xfff3a0, { at: [0, 0.345, 0.575] });
    // Bocão de dentes à mostra.
    b.sphere(0.12, 0x2c1730, { at: [0, -0.01, 0.455], scale: [1.35, 0.42, 0.55] });
    for (let i = -3; i <= 3; i++) {
      const [x, z] = [i * 0.04, 0.522 - Math.abs(i) * 0.011];
      b.cone(0.013, 0.05, 0xfdf6e0, { at: [x, 0.028, z], rot: [Math.PI, 0, 0] }, 4);
      b.cone(0.013, 0.05, 0xfdf6e0, { at: [x + 0.018, -0.046, z] }, 4);
    }
  }
  const parts = b.build('fins').geometry;
  const merged = mergeGeometries([trunk(pattern), parts])!;
  parts.dispose();
  return merged;
}

export interface FishMesh extends Mesh<BufferGeometry, MeshStandardMaterial> {
  swim: {
    /** Fase e força da ondulação do corpo. */
    phase: { value: number };
    bend: { value: number };
    /** 1 debaixo d'água, 0 fora dela: tira a cor da água de cima do peixe. */
    wet: { value: number };
    water: { value: Color };
    level: { value: number };
    fade: { value: number };
  };
}

/** O corpo ondula no shader, e o que está debaixo d'água toma a cor dela conforme a profundidade. */
export function createFish(): FishMesh {
  const swim = { phase: { value: 0 }, bend: { value: 0.06 }, wet: { value: 1 }, water: { value: new Color() }, level: { value: 0 }, fade: { value: 1 } };
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: DoubleSide, transparent: true, forceSinglePass: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uPhase: swim.phase, uBend: swim.bend, uWet: swim.wet, uWater: swim.water, uLevel: swim.level, uFade: swim.fade });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uPhase;\nuniform float uBend;\nvarying float vHeight;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float loose = 0.12 + smoothstep(0.35, -0.5, position.z);
        transformed.x += sin(position.z * 5.5 + uPhase) * uBend * loose;
        vHeight = (modelMatrix * vec4(transformed, 1.0)).y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWet;\nuniform float uLevel;\nuniform float uFade;\nuniform vec3 uWater;\nvarying float vHeight;')
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        float under = smoothstep(0.03, -0.05, vHeight - uLevel) * uWet;
        float murk = 1.0 - exp(-max(0.0, uLevel - vHeight) * 1.1);
        // Mais escuro que a água, e não da cor dela: é o vulto que se enxerga de longe.
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uWater, under * (0.3 + 0.55 * murk));
        gl_FragColor.a = uFade * mix(1.0, 0.95 - murk * 0.6, under);`,
      );
  };
  const mesh = new Mesh(new BufferGeometry(), material) as unknown as FishMesh;
  mesh.name = 'fish';
  mesh.swim = swim;
  mesh.visible = false;
  // Depois da água, que não escreve profundidade em primeira pessoa.
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}
