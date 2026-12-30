import { Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry } from 'three';
import { PALETTE } from '../../config/palette';

const [DROPS, RINGS, GRAVITY] = [40, 5, 7.5];

export interface Splash {
  object: Group;
  /** Gotas para cima e um anel que se abre. `force` 1 é um peixe pulando. */
  burst(u: number, level: number, v: number, force: number): void;
  ring(u: number, level: number, v: number, size: number): void;
  update(dt: number): void;
  clear(): void;
}

/** Respingos e anéis na água. Tudo reaproveitado: nada nasce durante a pesca. */
export function createSplash(): Splash {
  const object = new Group();
  const drops = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: PALETTE.water.foam }), DROPS);
  drops.name = 'drops';
  drops.frustumCulled = false;
  const flying = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, floor: 0 }));
  const rings = Array.from({ length: RINGS }, () => {
    const mesh = new Mesh(new RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PALETTE.water.foam, transparent: true, depthWrite: false }));
    mesh.name = 'ring';
    mesh.renderOrder = 2;
    mesh.visible = false;
    return { mesh, age: 1, size: 1 };
  });
  object.add(drops, ...rings.map((r) => r.mesh));
  const matrix = new Matrix4();
  let [nextDrop, nextRing] = [0, 0];

  const ring: Splash['ring'] = (u, level, v, size) => {
    const r = rings[nextRing++ % RINGS]!;
    r.mesh.position.set(u, level + 0.035, v);
    r.age = 0;
    r.size = size;
  };
  return {
    object,
    ring,
    burst(u, level, v, force) {
      ring(u, level, v, 0.5 + force);
      const count = Math.round(5 + force * 14);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random();
        const out = (0.3 + Math.random() * 0.8) * (0.5 + force * 0.8);
        Object.assign(flying[nextDrop++ % DROPS]!, { x: u, y: level, z: v, vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: (1.3 + Math.random() * 1.7) * (0.6 + force * 0.6), size: 0.018 + Math.random() * 0.03 * (0.6 + force), floor: level - 0.05 });
      }
    },
    update(dt) {
      flying.forEach((d, i) => {
        d.vy -= GRAVITY * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        if (d.y < d.floor) d.size = 0;
        drops.setMatrixAt(i, matrix.makeScale(d.size, d.size * 1.25, d.size).setPosition(d.x, d.y, d.z));
      });
      drops.instanceMatrix.needsUpdate = true;
      for (const r of rings) {
        r.age += dt / 1.1;
        r.mesh.visible = r.age < 1;
        r.mesh.scale.setScalar(r.size * (0.25 + Math.sqrt(Math.min(1, r.age)) * 0.9));
        r.mesh.material.opacity = 0.75 * (1 - r.age);
      }
    },
    clear() {
      for (const d of flying) d.size = 0;
      for (const r of rings) r.age = 1;
    },
  };
}
