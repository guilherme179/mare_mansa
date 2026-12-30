import { BufferGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { PALETTE } from '../config/palette';
import type { PartOptions, ShapeBuilder, Vec3 } from '../render/ShapeBuilder';

/** Telhado de duas águas com a cumeeira no eixo x. */
export function gableRoof(b: ShapeBuilder, width: number, depth: number, top: number, rise: number, colors: [number, number], rows = 5): void {
  const run = depth / 2 + 0.3;
  const slope = Math.atan2(rise, run);
  const length = Math.hypot(run, rise);
  const tiles = Math.round(width / 0.42);
  const tile = (width + 0.4) / tiles;
  for (const side of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      for (let k = 0; k < tiles; k++) {
        // Como na cabana: a sobreposição das fileiras cabe nos dois chanfros.
        b.box([tile - 0.02, 0.12, length / rows + 0.08], colors[(r + k) % 3 === 0 ? 1 : 0], {
          at: [-(width + 0.4) / 2 + tile * (k + 0.5), top + rise * t, side * run * (1 - t)],
          rot: [side * slope, 0, 0],
        }, 0.055);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    b.box([width - 0.08, rise / 7 + 0.02, depth * (1 - i / 7)], PALETTE.plasterDark, { at: [0, top + (i + 0.5) * (rise / 7) - 0.08, 0] }, 0.01);
  }
  b.cylinder(0.08, 0.08, width + 0.55, PALETTE.woodDark, { at: [0, top + rise + 0.04, 0], rot: [0, 0, Math.PI / 2] });
}

export function walls(b: ShapeBuilder, w: number, h: number, d: number, colors: [number, number], post: number): void {
  const planks = 6;
  b.box([w + 0.2, 0.25, d + 0.2], PALETTE.stone, { at: [0, 0.1, 0] });
  for (let i = 0; i < planks; i++) b.box([w, h / planks + 0.015, d], colors[i % 2]!, { at: [0, 0.2 + (i + 0.5) * (h / planks), 0] });
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box([0.2, h + 0.1, 0.2], post, { at: [x, 0.2 + h / 2, z] });
}

export function fish(b: ShapeBuilder, at: Vec3, color: number, size = 1): void {
  const [x, y, z] = at;
  b.sphere(0.22 * size, color, { at, scale: [1.3, 0.65, 0.35] });
  b.cone(0.14 * size, 0.22 * size, color, { at: [x - 0.34 * size, y, z], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3] }, 4);
}

export const GOLD = 0xffc53d;
const LAMP = 0xffd877;

/** Bolinha com poucas faces, para o que é pequeno e se repete. */
export function ball(b: ShapeBuilder, radius: number, color: number, o: PartOptions = {}): void {
  b.add(new SphereGeometry(radius, ...(radius < 0.12 ? [6, 4] : [8, 5])), color, o);
}

/** Faces planas soltas; cada polígono tem os cantos no sentido anti-horário de quem olha. */
export function facets(b: ShapeBuilder, color: number, polygons: readonly (readonly Vec3[])[], o: PartOptions = {}): void {
  const g = new BufferGeometry();
  const corners = polygons.flatMap((p) => p.slice(2).flatMap((_, i) => [p[0]!, p[i + 1]!, p[i + 2]!]));
  g.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
  g.computeVertexNormals();
  b.add(g, color, o);
}

/** Andar de cima: as mesmas tábuas das paredes, sem a base de pedra. */
export function upperFloor(b: ShapeBuilder, w: number, h: number, d: number, y: number, colors: [number, number], post: number): void {
  const planks = 4;
  for (let i = 0; i < planks; i++) b.box([w, h / planks + 0.015, d], colors[i % 2]!, { at: [0, y + (i + 0.5) * (h / planks), 0] });
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box([0.2, h + 0.05, 0.2], post, { at: [x, y + h / 2, z] });
  b.box([w + 0.16, 0.14, d + 0.16], post, { at: [0, y, 0] });
}

/** Janela com moldura e venezianas, virada para a frente. */
export function shutterWindow(b: ShapeBuilder, [x, y, z]: Vec3, w: number, h: number, frame: number, shutter: number): void {
  b.box([w + 0.12, h + 0.12, 0.08], frame, { at: [x, y, z] }, 0);
  b.box([w, h, 0.1], PALETTE.glass, { at: [x, y, z + 0.01] }, 0);
  b.box([0.05, h, 0.12], frame, { at: [x, y, z + 0.01] }, 0);
  for (const side of [-1, 1]) b.box([w * 0.42, h + 0.08, 0.06], shutter, { at: [x + side * (w * 0.71 + 0.06), y, z + 0.03] }, 0);
}

export function flowerBox(b: ShapeBuilder, [x, y, z]: Vec3, width: number, colors: readonly number[] = [PALETTE.pink, PALETTE.red]): void {
  b.box([width, 0.14, 0.2], PALETTE.wood, { at: [x, y, z] }, 0);
  const count = Math.max(3, Math.round(width / 0.2));
  for (let i = 0; i < count; i++) {
    ball(b, 0.11, i % 3 === 1 ? PALETTE.leafLight : colors[i % colors.length]!, { at: [x + ((i + 0.5) / count - 0.5) * width, y + 0.12, z + 0.02] });
  }
}

/** Toldo listrado com barrado, caindo para a frente. */
export function awning(b: ShapeBuilder, [x, y, z]: Vec3, width: number, depth: number, colors: readonly [number, number], slope = 0.2): void {
  const stripes = Math.round(width / 0.32) | 1;
  const step = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const at = x + (i + 0.5) * step - width / 2;
    b.box([step, 0.07, depth], colors[i % 2]!, { at: [at, y, z], rot: [slope, 0, 0] }, 0);
    b.box([step * 0.9, 0.14, 0.05], colors[i % 2]!, { at: [at, y - Math.sin(slope) * depth / 2 - 0.05, z + Math.cos(slope) * depth / 2] }, 0);
  }
}

/** Varal de bandeirinhas entre dois pontos. */
export function bunting(b: ShapeBuilder, from: Vec3, to: Vec3, sag = 0.25): void {
  const colors = [PALETTE.yellow, PALETTE.red, PALETTE.teal, PALETTE.pink, PALETTE.white];
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const count = Math.max(3, Math.round(Math.hypot(dx, dy, dz) / 0.24));
  const turn = -Math.atan2(dz, dx);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const y = from[1] + dy * t - Math.sin(t * Math.PI) * sag;
    const at: Vec3 = [from[0] + dx * t, y, from[2] + dz * t];
    b.group({ at, rot: [0, turn, 0] }, () => {
      b.cone(0.13, 0.26, colors[i % colors.length]!, { at: [0, -0.13, 0], rot: [Math.PI, 0, 0], scale: [1, 1, 0.25] }, 4);
      b.box([0.26, 0.03, 0.03], PALETTE.white, { rot: [0, 0, Math.atan2(dy / count - Math.cos(t * Math.PI) * sag * Math.PI / count, 0.24)] }, 0);
    });
  }
}

export function lantern(b: ShapeBuilder, [x, y, z]: Vec3, color = LAMP): void {
  ball(b, 0.14, color, { at: [x, y, z], scale: [1, 1.2, 1] });
  b.cylinder(0.07, 0.07, 0.05, PALETTE.iron, { at: [x, y + 0.17, z] }, 6);
}

/** Mastro com bandeirola e ponta dourada. */
export function pennant(b: ShapeBuilder, [x, y, z]: Vec3, height: number, color: number): void {
  b.cylinder(0.035, 0.045, height, PALETTE.woodDark, { at: [x, y + height / 2, z] }, 6);
  b.cone(0.17, 0.55, color, { at: [x + 0.29, y + height - 0.2, z], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.25] }, 4);
  ball(b, 0.08, GOLD, { at: [x, y + height + 0.04, z] });
}

/** Telhado simples de duas águas, com a cumeeira no eixo z: para lucarnas e casinhas. */
export function smallRoof(b: ShapeBuilder, width: number, depth: number, top: number, rise: number, colors: readonly [number, number]): void {
  const run = width / 2 + 0.16;
  const slope = Math.atan2(rise, run);
  const strips = 3;
  for (const side of [1, -1]) {
    for (let i = 0; i < strips; i++) {
      b.box([Math.hypot(run, rise) + 0.04, 0.1, (depth + 0.2) / strips], colors[i % 2]!, {
        at: [side * run / 2, top + rise / 2, ((i + 0.5) / strips - 0.5) * (depth + 0.2)],
        rot: [0, 0, -side * slope],
      }, 0.04);
    }
  }
  b.cylinder(0.06, 0.06, depth + 0.3, PALETTE.woodDark, { at: [0, top + rise + 0.03, 0], rot: [Math.PI / 2, 0, 0] }, 6);
}

/** Corpo de uma lucarna, com o telhadinho; a frente fica em z = depth / 2. */
export function dormer(b: ShapeBuilder, at: Vec3, [w, h, d]: Vec3, wall: number, roof: readonly [number, number]): void {
  const rise = w * 0.45;
  b.group({ at }, () => {
    b.box([w, h, d], wall, { at: [0, h / 2, 0] });
    // Degraus fecham o triângulo da frente, embaixo do telhado.
    for (let i = 0; i < 3; i++) b.box([w * (1 - (i + 0.5) / 3), rise / 3, d], wall, { at: [0, h + (i + 0.5) * (rise / 3), 0] }, 0);
    smallRoof(b, w, d, h, rise, roof);
  });
}

/** Telhado em cone, em anéis de telhas, com a ponta dourada. */
export function coneRoof(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, height: number, colors: readonly [number, number]): void {
  const rings = 4;
  for (let i = 0; i < rings; i++) {
    const at = (k: number): number => radius * (1 - k / rings);
    b.cylinder(at(i + 1) * 0.92, at(i) + 0.03, height / rings + 0.02, colors[i % 2]!, { at: [x, y + (i + 0.5) * (height / rings), z] }, 12);
  }
  ball(b, 0.1, GOLD, { at: [x, y + height + 0.05, z] });
}

/** Corpo de torre redonda, em faixas de dois tons. */
export function roundTower(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, height: number, colors: readonly [number, number], bands = 5): void {
  for (let i = 0; i < bands; i++) {
    b.cylinder(radius, radius, height / bands, colors[i % 2]!, { at: [x, y + (i + 0.5) * (height / bands), z] }, 14);
  }
}

/** Guarda-sol de gomos com a mesinha embaixo. */
export function parasol(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, colors: readonly [number, number]): void {
  b.cylinder(0.03, 0.03, 1.8, PALETTE.white, { at: [x, y + 0.9, z] }, 6);
  b.cone(radius, 0.36, colors[0], { at: [x, y + 1.7, z] }, 10);
  b.cone(radius * 0.66, 0.27, colors[1], { at: [x, y + 1.8, z] }, 10);
  b.cone(radius * 0.32, 0.16, colors[0], { at: [x, y + 1.89, z] }, 10);
  b.cylinder(0.34, 0.34, 0.06, PALETTE.woodLight, { at: [x, y + 0.62, z] }, 12);
}
