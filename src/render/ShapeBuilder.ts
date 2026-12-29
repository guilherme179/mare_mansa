import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export type Vec3 = [number, number, number];

export interface PartOptions {
  at?: Vec3;
  rot?: Vec3;
  scale?: Vec3;
}

export const vertexMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });

/**
 * Junta várias formas coloridas em uma única malha (1 draw call por entidade).
 * É a base da modelagem procedural do jogo.
 */
export class ShapeBuilder {
  private readonly parts: BufferGeometry[] = [];

  add(geometry: BufferGeometry, color: number, { at, rot, scale }: PartOptions = {}): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    g.deleteAttribute('uv');
    g.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...(at ?? [0, 0, 0])),
        new Quaternion().setFromEuler(new Euler(...(rot ?? [0, 0, 0]))),
        new Vector3(...(scale ?? [1, 1, 1])),
      ),
    );
    const c = new Color(color);
    const count = g.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  box(size: Vec3, color: number, o: PartOptions = {}, radius = 0.06): this {
    const r = Math.min(radius, Math.min(...size) * 0.45);
    return this.add(new RoundedBoxGeometry(size[0], size[1], size[2], 2, r), color, o);
  }

  cylinder(top: number, bottom: number, height: number, color: number, o: PartOptions = {}, sides = 10): this {
    return this.add(new CylinderGeometry(top, bottom, height, sides), color, o);
  }

  cone(radius: number, height: number, color: number, o: PartOptions = {}, sides = 10): this {
    return this.add(new ConeGeometry(radius, height, sides), color, o);
  }

  sphere(radius: number, color: number, o: PartOptions = {}): this {
    return this.add(new SphereGeometry(radius, 12, 9), color, o);
  }

  capsule(radius: number, length: number, color: number, o: PartOptions = {}): this {
    return this.add(new CapsuleGeometry(radius, length, 4, 10), color, o);
  }

  torus(radius: number, tube: number, color: number, o: PartOptions = {}): this {
    return this.add(new TorusGeometry(radius, tube, 8, 20), color, o);
  }

  /** Bolha irregular e suave, para copas, arbustos e pedras. */
  blob(radius: number, color: number, o: PartOptions = {}, roughness = 0.1): this {
    const raw = new IcosahedronGeometry(radius, 2);
    raw.deleteAttribute('uv');
    raw.deleteAttribute('normal');
    const g = mergeVertices(raw);
    raw.dispose();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const k = 1 + roughness * Math.sin((x * 7.1 + y * 5.3) / radius) * Math.cos((z * 6.7 - y * 3.1) / radius);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return this.add(g, color, o);
  }

  build(name = 'shape'): Mesh {
    const merged = mergeGeometries(this.parts);
    if (!merged) throw new Error(`Falha ao unir a geometria de "${name}"`);
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    const mesh = new Mesh(merged, vertexMaterial);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
