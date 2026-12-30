import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  type Material,
} from 'three';
import { CAMERA } from '../../config/camera';
import type { SeaSpot } from '../../config/seaSpots';
import type { WaterLook } from '../../render/environment/Water';
import { ShapeBuilder, vertexMaterial, type Vec3 } from '../../render/ShapeBuilder';
import { TAU } from '../decorationParts';

/** Cenário de um mar, com a origem no ponto que a câmera olha. */
export interface SeaScene {
  object: Group;
  water: WaterLook;
  update(time: number): void;
}

export type SeaBuilder = (spot: SeaSpot) => SeaScene;
export type Floor = (x: number, z: number) => number;

export const { smoothstep } = MathUtils;
export const mix = MathUtils.lerp;
/** Máximo com emenda suave, para relevos que se encontram. */
export const softMax = (a: number, b: number, reach: number): number => Math.max(a, b) + (Math.max(reach - Math.abs(a - b), 0) / reach) ** 2 * reach * 0.25;

/** Manchas macias por cima da água: sombra, névoa. */
export const veilMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
/**
 * O que brilha: metade luz somada, metade tinta por cima. Só somada, o ouro fica verde e a espuma
 * fica ciano sobre o azul do mar. A força da cor de cada cópia vira opacidade.
 */
const glowMaterial = new MeshBasicMaterial({
  vertexColors: true, transparent: true, depthWrite: false, premultipliedAlpha: true,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
});
glowMaterial.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float strength = max(max(vColor.r, vColor.g), max(vColor.b, 0.0001));
      diffuseColor.rgb /= strength;
      diffuseColor.a *= pow(min(strength, 1.0), 0.6);`)
    .replace('#include <premultiplied_alpha_fragment>', `#include <premultiplied_alpha_fragment>
      gl_FragColor.a *= 0.55;`);
};
const floorMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

/** Inclinação que deixa um disco deitado de frente para a câmera. */
export const FACING = Math.PI / 2 - CAMERA.elevation;

/** Fundo do mar em relevo, pintado por vértice. */
export function seaFloor(size: readonly [number, number], z: number, step: number, floor: Floor, paint: (color: Color, x: number, z: number, y: number) => void): Mesh {
  const g = new PlaneGeometry(size[0], size[1], Math.round(size[0] / step), Math.round(size[1] / step)).rotateX(-Math.PI / 2).translate(0, 0, z);
  g.deleteAttribute('uv');
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    const y = floor(p.getX(i), p.getZ(i));
    p.setY(i, y);
    paint(c, p.getX(i), p.getZ(i), y);
    c.toArray(colors, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new Mesh(g, floorMaterial);
  mesh.name = 'sea-floor';
  mesh.receiveShadow = true;
  return mesh;
}

/** Disco deitado de raio 1, cheio no meio e sumindo na beira. `points` faz uma estrela. */
function softDisc(sides: number, points: boolean): BufferGeometry {
  const position = [0, 0, 0];
  const color = [1, 1, 1, 1];
  const index: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU;
    const reach = points && i % 2 ? 0.14 : 1;
    position.push(Math.cos(a) * reach * 0.5, 0, Math.sin(a) * reach * 0.5, Math.cos(a) * reach, 0, Math.sin(a) * reach);
    color.push(1, 1, 1, 0.42, 1, 1, 1, 0);
    const [m, o, m2, o2] = [1 + i * 2, 2 + i * 2, 1 + ((i + 1) % sides) * 2, 2 + ((i + 1) % sides) * 2];
    index.push(0, m2, m, m, m2, o, m2, o2, o);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('color', new Float32BufferAttribute(color, 4));
  g.setIndex(index);
  return g;
}

/** Névoa ou sombra de nuvem: manchas paradas em uma malha só. */
export function createVeil(spots: readonly { at: Vec3; size: readonly [number, number]; color: number; alpha: number }[]): Mesh {
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const c = new Color();
  for (const { at, size, color: hex, alpha } of spots) {
    const disc = softDisc(20, false);
    const [p, a, start] = [disc.getAttribute('position'), disc.getAttribute('color'), position.length / 3];
    c.setHex(hex);
    for (let i = 0; i < p.count; i++) {
      position.push(at[0] + p.getX(i) * size[0], at[1], at[2] + p.getZ(i) * size[1]);
      color.push(c.r, c.g, c.b, a.getW(i) * alpha);
    }
    index.push(...[...disc.index!.array].map((i) => i + start));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('color', new Float32BufferAttribute(color, 4));
  g.setIndex(index);
  const mesh = new Mesh(g, veilMaterial);
  mesh.name = 'veil';
  mesh.renderOrder = 3;
  return mesh;
}

const pose = new Object3D();
pose.rotation.order = 'YXZ';

/** Várias cópias que se movem, em um desenho só. */
export class Flock {
  readonly mesh: InstancedMesh;

  constructor(name: string, geometry: BufferGeometry, readonly count: number, material: Material = vertexMaterial) {
    this.mesh = new InstancedMesh(geometry, material, count);
    this.mesh.name = name;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    // As cópias se espalham pelo cenário inteiro, que está sempre na tela.
    this.mesh.frustumCulled = false;
  }

  /** Giros na ordem rumo, arfagem e rolagem. */
  place(i: number, x: number, y: number, z: number, turn = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx): void {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, turn, roll);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    this.mesh.setMatrixAt(i, pose.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  tint(i: number, color: Color): void {
    this.mesh.setColorAt(i, color);
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** Halos, espuma, respingos e brilhos: discos que se apagam pela cor. */
export class Glow extends Flock {
  private readonly shade = new Color();

  constructor(count: number, shape: 'disc' | 'star' = 'disc') {
    super(`glow-${shape}`, softDisc(shape === 'star' ? 8 : 14, shape === 'star'), count, glowMaterial);
    this.mesh.renderOrder = 4;
    for (let i = 0; i < count; i++) this.tint(i, this.shade.setScalar(0));
  }

  /** `size` em x e z; `facing` vira o disco para a câmera. */
  light(i: number, at: Vec3, size: readonly [number, number], color: number, strength: number, facing = false, spin = 0): void {
    if (facing) this.place(i, ...at, 0, FACING, 0, size[0], 1, size[1]);
    else this.place(i, ...at, spin, 0, 0, size[0], 1, size[1]);
    this.tint(i, this.shade.setHex(color).multiplyScalar(Math.max(0, strength)));
  }
}

/** Vulto que nada logo abaixo da superfície e dobra o corpo pelo caminho. */
export function createSilhouette(length: number, profile: readonly (readonly [number, number])[], color: number, sections = 26): { mesh: Mesh; swim(path: (d: number) => readonly [number, number], d: number, time: number, alpha: number): void } {
  const g = new BufferGeometry();
  const position = new Float32BufferAttribute(new Float32Array((sections + 1) * 12), 3).setUsage(DynamicDrawUsage);
  const colors = new Float32BufferAttribute(new Float32Array((sections + 1) * 16), 4).setUsage(DynamicDrawUsage);
  g.setAttribute('position', position);
  g.setAttribute('color', colors);
  const index: number[] = [];
  for (let i = 0; i < sections; i++) for (let k = 0; k < 3; k++) index.push(i * 4 + k, i * 4 + k + 4, i * 4 + k + 1, i * 4 + k + 1, i * 4 + k + 4, i * 4 + k + 5);
  g.setIndex(index);
  const c = new Color(color);
  const widths = Array.from({ length: sections + 1 }, (_, i) => {
    const t = i / sections;
    const k = Math.max(1, profile.findIndex(([at]) => at >= t));
    const [[t0, w0], [t1, w1]] = [profile[k - 1]!, profile[k]!];
    return mix(w0, w1, smoothstep(t, t0, t1));
  });
  const mesh = new Mesh(g, veilMaterial);
  mesh.name = 'silhouette';
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return {
    mesh,
    swim(path, d, time, alpha) {
      mesh.visible = alpha > 0.01;
      if (!mesh.visible) return;
      for (let i = 0; i <= sections; i++) {
        const t = i / sections;
        const [x, z] = path(d - t * length);
        const [nx, nz] = path(d - t * length + 0.05);
        const l = Math.hypot(nx - x, nz - z) || 1;
        const [rx, rz] = [-(nz - z) / l, (nx - x) / l];
        const sway = Math.sin(time * 1.3 - t * 3.4) * t * t * length * 0.045;
        const w = widths[i]!;
        [-w - length * 0.022, -w * 0.72, w * 0.72, w + length * 0.022].forEach((side, k) => {
          position.setXYZ(i * 4 + k, x + rx * (side + sway), 0.22, z + rz * (side + sway));
          colors.setXYZW(i * 4 + k, c.r, c.g, c.b, k === 0 || k === 3 ? 0 : alpha);
        });
      }
      position.needsUpdate = colors.needsUpdate = true;
    },
  };
}

/**
 * Corpo de bicho arqueado como um pedaço de roda: gira em volta do eixo e desliza para fora da
 * água pela cabeça, com o rabo por último. `profile` traz [ao longo, meia largura, meia altura].
 */
export function archedBody(b: ShapeBuilder, length: number, radius: number, profile: readonly (readonly [number, number, number])[], top: number, belly: number, sides = 12, segments = 20): void {
  const span = length / radius;
  const at = (t: number): [number, number] => {
    const k = Math.max(1, profile.findIndex(([s]) => s >= t));
    const [[t0, w0, h0], [t1, w1, h1]] = [profile[k - 1]!, profile[k]!];
    const s = smoothstep(t, t0, t1) * 0.5 + ((t - t0) / (t1 - t0)) * 0.5;
    return [mix(w0, w1, s), mix(h0, h1, s)];
  };
  const sheet = (from: number, to: number, count: number): BufferGeometry => {
    const position: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = (0.5 - t) * span;
      const [w, h] = at(t);
      for (let k = 0; k <= count; k++) {
        const a = from + ((to - from) * k) / count;
        const out = radius + Math.cos(a) * h;
        position.push(Math.sin(a) * w, Math.cos(angle) * out, Math.sin(angle) * out);
        const [nx, ny] = [Math.sin(a) / Math.max(w, 0.01), Math.cos(a) / Math.max(h, 0.01)];
        const l = Math.hypot(nx, ny);
        normal.push(nx / l, (Math.cos(angle) * ny) / l, (Math.sin(angle) * ny) / l);
        if (i < segments && k < count) {
          const n = i * (count + 1) + k;
          index.push(n, n + 1, n + count + 1, n + 1, n + count + 2, n + count + 1);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    g.setIndex(index);
    return g;
  };
  const cut = 1.95;
  b.add(sheet(-cut, cut, Math.round(sides * 0.65)), top);
  b.add(sheet(cut, TAU - cut, Math.round(sides * 0.35)), belly);
}

/** Desenha na roda de `archedBody`, no ponto `t` do corpo; z aponta para a cabeça. */
export function onArch(b: ShapeBuilder, length: number, radius: number, t: number, draw: () => void): void {
  const angle = ((0.5 - t) * length) / radius;
  b.group({ at: [0, Math.cos(angle) * radius, Math.sin(angle) * radius], rot: [angle, 0, 0] }, draw);
}

/** Clareia de baixo para cima: o fundo é mais escuro, o topo pega sol. */
export function shadeUp(g: BufferGeometry, low: number, high: number, dark: number, light: number): BufferGeometry {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color') as BufferAttribute];
  for (let i = 0; i < p.count; i++) {
    const k = mix(dark, light, smoothstep(p.getY(i), low, high));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * mix(k, 1, 0.25));
  }
  return g;
}

/** Malha parada que faz e recebe sombra. */
export function solid(name: string, geometry: BufferGeometry, material: Material = vertexMaterial): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Junta as malhas paradas do cenário no grupo e devolve o grupo. */
export function sceneGroup(name: string, { view }: SeaSpot, ...meshes: Object3D[]): Group {
  const group = new Group();
  group.name = name;
  group.position.set(view.u, 0, view.v);
  group.add(...meshes);
  return group;
}

/** Gaivotas de longe: corpo e asas em dois desenhos. */
export function createGulls(count: number): { meshes: InstancedMesh[]; place(i: number, x: number, y: number, z: number, turn: number, flap: number, size?: number): void } {
  const body = new ShapeBuilder()
    .sphere(0.16, 0xfaf8f2, { scale: [0.8, 0.75, 1.7] })
    .sphere(0.1, 0xfaf8f2, { at: [0, 0.08, 0.27] })
    .cone(0.04, 0.14, 0xf5bd45, { at: [0, 0.06, 0.41], rot: [Math.PI / 2, 0, 0] }, 6);
  return birds(count, body, new ShapeBuilder().box([0.55, 0.035, 0.24], 0xfaf8f2, { at: [0.33, 0, 0] }).box([0.18, 0.04, 0.18], 0x4b5158, { at: [0.66, 0, 0] }));
}

/** Bichos de asa: `wing` é a da direita, e a outra é ela virada. */
export function birds(count: number, body: ShapeBuilder, wing: ShapeBuilder): ReturnType<typeof createGulls> {
  const bodies = new Flock('birds', body.build().geometry, count);
  const wings = new Flock('wings', wing.build().geometry, count * 2);
  return {
    meshes: [bodies.mesh, wings.mesh],
    place(i, x, y, z, turn, flap, size = 1) {
      bodies.place(i, x, y, z, turn, 0, 0, size);
      wings.place(i * 2, x, y, z, turn, 0, flap, size);
      wings.place(i * 2 + 1, x, y, z, turn + Math.PI, 0, flap, size);
    },
  };
}
