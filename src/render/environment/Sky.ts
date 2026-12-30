import { BackSide, Color, Group, Mesh, MeshBasicMaterial, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { SkyLook } from '../../config/seaSpots';
import { createRandom } from '../../core/random';
import type { Entity } from '../../entities/Entity';
import { ShapeBuilder } from '../ShapeBuilder';

export interface SkyEntity extends Entity {
  /** Põe o céu em volta de um lugar; null o esconde, já que a câmera da vila nunca olha para cima. */
  show(look: SkyLook | null, u?: number, v?: number): void;
}

const RADIUS = 420;
/** As nuvens ficam atrás de tudo o que há em cada lugar, e na frente do céu. */
const CLOUD_DISTANCE = 230;

function clouds(): Mesh {
  const random = createRandom(17);
  const b = new ShapeBuilder();
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + random() * 0.3;
    const size = 6 + random() * 7;
    const at = [Math.sin(a) * CLOUD_DISTANCE, 20 + random() * 48, Math.cos(a) * CLOUD_DISTANCE] as const;
    // De frente para o centro: larga dos lados e rasa na profundidade.
    b.group({ at: [...at], rot: [0, a, 0] }, () => {
      for (let k = -2; k <= 2; k++) {
        const r = size * (1 - Math.abs(k) * 0.24) * (0.85 + random() * 0.3);
        b.sphere(r, 0xffffff, { at: [k * size * 0.95, r * 0.42, 0], scale: [1.15, 0.72, 0.5] });
      }
      b.sphere(size, 0xffffff, { at: [0, 0, 0], scale: [2.9, 0.32, 0.5] });
    });
  }
  const mesh = b.build('clouds');
  // Barriga azulada, para a nuvem ter volume sem depender da luz da cena.
  const [normal, color] = [mesh.geometry.getAttribute('normal'), mesh.geometry.getAttribute('color')];
  for (let i = 0; i < color.count; i++) {
    const shade = 0.86 + 0.14 * Math.min(1, Math.max(0, normal.getY(i) + 0.6));
    color.setXYZ(i, shade, 0.5 + shade * 0.5, 0.75 + shade * 0.25);
  }
  mesh.material = new MeshBasicMaterial({ vertexColors: true });
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

/** Céu em degradê, com nuvens de desenho. Só existe em primeira pessoa. */
export function createSky(): SkyEntity {
  const group = new Group();
  group.name = 'sky';
  group.visible = false;
  const uniforms = { uTop: { value: new Color() }, uHaze: { value: new Color() }, uSun: { value: new Vector3() } };
  const dome = new Mesh(
    new SphereGeometry(RADIUS, 24, 16),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: 'varying vec3 vAt; void main() { vAt = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uHaze;
        uniform vec3 uSun;
        varying vec3 vAt;
        void main() {
          vec3 at = normalize(vAt);
          vec3 color = mix(uHaze, uTop, pow(smoothstep(0.0, 0.75, at.y), 0.6));
          float near = dot(at, uSun);
          color = mix(color, vec3(1.0, 0.93, 0.72), pow(max(near, 0.0), 14.0) * 0.5);
          color = mix(color, vec3(1.0, 0.98, 0.88), smoothstep(0.9962, 0.9972, near));
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  let puffs: Mesh | undefined;
  group.add(dome);
  return {
    object: group,
    show(look, u = 0, v = 0) {
      group.visible = look !== null;
      if (!look) return;
      if (!puffs) group.add((puffs = clouds()));
      group.position.set(u, 0, v);
      uniforms.uTop.value.setHex(look.top);
      uniforms.uHaze.value.setHex(look.haze);
      (puffs.material as MeshBasicMaterial).color.setHex(look.clouds);
      const up = 0.3;
      if (look.sun === null) uniforms.uSun.value.set(0, -1, 0);
      else uniforms.uSun.value.set(Math.sin(look.sun) * Math.cos(up), Math.sin(up), Math.cos(look.sun) * Math.cos(up));
    },
    update: (dt) => {
      if (puffs && group.visible) puffs.rotation.y += dt * 0.0022;
    },
  };
}
