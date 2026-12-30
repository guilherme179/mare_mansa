import { Mesh } from 'three';
import { PALETTE } from '../../config/palette';
import { ShapeBuilder, vertexMaterial } from '../../render/ShapeBuilder';
import { swellHeight, type Swell } from '../../render/environment/Water';
import { waveHeight } from '../../world/waves';
import { hullMaterial } from '../Boat';
import { facets } from '../buildingParts';
import { orb, tube } from '../decorationParts';
import { gunwale, hullBand, type HullShape } from '../hull';
import { archedBody, createGulls, createVeil, Flock, Glow, onArch, sceneGroup, smoothstep, solid, type SeaBuilder } from './seaParts';

/** De lado para a linha de pesca: barco e boia sobem e descem juntos. */
const SWELL: Swell = { dirU: 0.32, dirV: 0.95, amplitude: 0.4, frequency: 0.36, speed: 0.8 };

const WHALE = { x: 3.6, z: -7.4, heading: -1.95, length: 9.6, radius: 5, period: 22, seconds: 11 };
/** A roda da baleia gira fora da água entre estes ângulos. */
const WHALE_SWEEP = WHALE.length / WHALE.radius / 2 + 0.95;
const DOLPHIN = { length: 2.5, radius: 2.9 };
/** Golfinhos do bando: atraso, posição na partida e altura do pulo. */
const POD = [{ late: 0, x: -5.6, z: -4.4, high: 1.75 }, { late: 0.4, x: -6.5, z: -3.5, high: 1.5 }, { late: 0.75, x: -7.2, z: -4.9, high: 1.6 }] as const;
const POD_PERIOD = 6.5;
const LEAP = { seconds: 1.5, reach: 4.2, heading: 1.35 };
const POD_LANES = [{ x: 0, z: 0, turn: 0 }, { x: 3.4, z: 9.8, turn: -0.2 }] as const;
const DROPS = 12;

function whale(): ShapeBuilder {
  const b = new ShapeBuilder();
  const { length, radius } = WHALE;
  const [back, belly] = [0x4a6f94, 0xe4eef0];
  archedBody(b, length, radius, [[0, 0.12, 0.1], [0.05, 0.62, 0.5], [0.18, 1.08, 0.84], [0.38, 1.16, 0.95], [0.6, 0.8, 0.72], [0.8, 0.34, 0.4], [0.94, 0.15, 0.17], [1, 0.05, 0.05]], back, belly, 16, 22);
  const on = (t: number, draw: () => void): void => onArch(b, length, radius, t, draw);
  // Respiradouro, olhos e as cracas de quem já viajou muito.
  on(0.17, () => {
    orb(b, 0.2, 0x3a5876, { at: [0, 0.8, 0], scale: [0.8, 0.35, 1.3] }, 8, 4);
    for (const s of [-1, 1]) orb(b, 0.07, 0x22303d, { at: [s * 1.02, 0.1, 0.35] }, 6, 4);
  });
  for (const [t, x, y, r] of [[0.08, 0.3, 0.5, 0.1], [0.1, 0.16, 0.6, 0.07], [0.09, -0.34, 0.51, 0.09], [0.12, -0.2, 0.65, 0.06], [0.3, 0.75, 0.67, 0.08], [0.33, 0.62, 0.77, 0.06]] as const) on(t, () => orb(b, r, 0xc9d6da, { at: [x, y, 0], scale: [1, 0.6, 1] }, 6, 3));
  on(0.66, () => orb(b, 0.3, back, { at: [0, 0.68, 0], scale: [0.35, 0.8, 1.3], rot: [-0.35, 0, 0] }, 8, 5));
  for (const s of [-1, 1]) on(0.3, () => orb(b, 0.9, 0x43678a, { at: [s * 1.55, -0.45, -0.2], scale: [1, 0.12, 0.42], rot: [0, s * 0.5, s * -0.35] }, 8, 5));
  // A cauda aponta para cima quando a baleia mergulha.
  on(0.97, () => b.group({ rot: [0.55, 0, 0] }, () => {
    for (const s of [-1, 1]) {
      orb(b, 0.82, back, { at: [s * 0.62, 0.06, -0.5], scale: [1, 0.12, 0.44], rot: [0, s * 0.42, 0] }, 10, 5);
      orb(b, 0.3, 0x5d84a8, { at: [s * 1.1, 0.08, -0.74], scale: [1, 0.2, 0.5], rot: [0, s * 0.5, 0] }, 7, 4);
    }
  }));
  return b;
}

function dolphin(): ShapeBuilder {
  const b = new ShapeBuilder();
  const { length, radius } = DOLPHIN;
  const [back, belly] = [0x8fb4d2, 0xf6fafa];
  archedBody(b, length, radius, [[0, 0.04, 0.04], [0.09, 0.09, 0.08], [0.15, 0.22, 0.22], [0.4, 0.34, 0.36], [0.7, 0.18, 0.22], [0.92, 0.05, 0.08], [1, 0.04, 0.04]], back, belly, 11, 13);
  const on = (t: number, draw: () => void): void => onArch(b, length, radius, t, draw);
  on(0.46, () => b.cone(0.22, 0.46, 0x6f97b8, { at: [0, 0.48, -0.08], rot: [-0.55, 0, 0], scale: [0.25, 1, 1] }, 6));
  for (const s of [-1, 1]) {
    on(0.2, () => orb(b, 0.035, 0x22303d, { at: [s * 0.21, 0.05, 0] }, 5, 3));
    on(0.34, () => orb(b, 0.27, 0x6f97b8, { at: [s * 0.37, -0.17, -0.1], scale: [1, 0.16, 0.45], rot: [0, s * 0.6, s * -0.5] }, 6, 4));
    on(0.98, () => orb(b, 0.29, 0x6f97b8, { at: [s * 0.2, 0, -0.1], scale: [1, 0.16, 0.5], rot: [0, s * 0.45, 0] }, 6, 4));
  }
  return b;
}

const SLOOP: HullShape = { length: 2.5, beam: 0.95, depth: 0.42, sheer: 0.16 };

/** Barquinho a vela, de casco azul e vela listrada. */
function sailboat(): ShapeBuilder {
  const b = new ShapeBuilder()
    .add(hullBand(SLOOP, 0, 0.7, 14, 3), PALETTE.blue)
    .add(hullBand(SLOOP, 0.7, 1, 14, 2), PALETTE.cream);
  for (let i = 0; i < 6; i++) b.box([gunwale(SLOOP, 0.12 + i * 0.13).x * 1.8, 0.05, 0.31], i % 2 ? PALETTE.wood : PALETTE.woodLight, { at: [0, -0.03, (0.12 + i * 0.13 - 0.5) * SLOOP.length] }, 0);
  b.cylinder(0.03, 0.045, 2.9, PALETTE.woodDark, { at: [0, 1.35, 0.2] }, 6);
  tube(b, [[0, 0.38, 0.2], [0, 0.42, -1.1]], [0.03, 0.025], PALETTE.woodDark, 1, 5);
  // Vela grande em faixas, com barriga de vento.
  const bands = 6;
  const edge = (t: number): [number, number, number] => [0.26 * Math.sin(t * Math.PI) * (1 - t * 0.4), 0.46 + t * 2.25, 0.14 - 1.2 * (1 - t) ** 0.9];
  for (let i = 0; i < bands; i++) {
    const [t0, t1] = [i / bands, (i + 1) / bands];
    const [a, c] = [edge(t0), edge(t1)];
    const mast = (y: number): [number, number, number] => [0, y, 0.16];
    const middle = (p: readonly [number, number, number]): [number, number, number] => [p[0] + 0.16, p[1], (p[2] + 0.16) / 2];
    facets(b, i === 2 || i === 4 ? PALETTE.red : PALETTE.white, [[mast(a[1]), mast(c[1]), middle(c), middle(a)], [middle(a), middle(c), c, a]]);
  }
  facets(b, PALETTE.cream, [[[0, 0.42, 1.12], [0.14, 1.1, 0.7], [0, 2.4, 0.24]], [[0, 0.42, 1.12], [0, 0.55, 0.3], [0.14, 1.1, 0.7]], [[0.14, 1.1, 0.7], [0, 0.55, 0.3], [0, 2.4, 0.24]]]);
  b.cone(0.09, 0.3, PALETTE.yellow, { at: [0, 2.72, 0.06], rot: [-Math.PI / 2, 0, 0], scale: [0.2, 1, 1] }, 4);
  return b;
}

function clouds(): ShapeBuilder {
  const b = new ShapeBuilder();
  const cloud = (x: number, y: number, z: number, size: number): unknown => b.group({ at: [x, y, z], scale: [size, size, size] }, () => {
    for (const [cx, cy, cz, r] of [[0, 0, 0, 1], [1.05, -0.12, 0.15, 0.78], [-1.1, -0.1, 0.1, 0.82], [0.45, 0.42, -0.2, 0.72], [-0.5, 0.36, -0.15, 0.66], [1.85, -0.28, 0.1, 0.46], [-1.95, -0.26, 0.12, 0.5]] as const) {
      b.blob(r, cy < -0.2 ? 0xeaf3f7 : 0xffffff, { at: [cx, cy, cz], scale: [1.15, 0.74, 0.95] }, 0.02, 3);
    }
  });
  cloud(-9, 3.4, -7.6, 1.15);
  cloud(11.4, 3, 5.6, 0.95);
  return b;
}

/** Nuvem tem luz própria: a sombra dela é clara. */
const cloudMaterial = vertexMaterial.clone();
cloudMaterial.emissive.setHex(0xa9c4d6);
cloudMaterial.emissiveIntensity = 0.55;

/** Mar aberto: ondas largas, companhia de gente grande e um horizonte de céu. */
export const openSea: SeaBuilder = (spot) => {
  const { u, v } = spot.view;
  const giant = solid('whale', whale().build().geometry);
  giant.rotation.order = 'YXZ';
  const pod = new Flock('dolphins', dolphin().build().geometry, POD.length);
  pod.mesh.castShadow = true;
  const sloop = solid('sailboat', sailboat().build().geometry, hullMaterial);
  sloop.rotation.order = 'YXZ';
  const sky = new Mesh(clouds().build().geometry, cloudMaterial);
  sky.name = 'clouds';
  const shade = createVeil([
    { at: [-8.4, 0.5, -3.4], size: [3.6, 1.9], color: 0x07405c, alpha: 0.34 },
    { at: [12, 0.5, 9.4], size: [3, 1.6], color: 0x07405c, alpha: 0.34 },
  ]);
  shade.renderOrder = 0;
  const gulls = createGulls(4);
  const spray = new Glow(DROPS + 5 + POD.length * 2 + 3);
  const foam = PALETTE.water.foam;
  const height = (x: number, z: number, time: number): number => waveHeight(u + x, v + z, time) + swellHeight(SWELL, u + x, v + z, time);

  const breach = (time: number): void => {
    const t = (time + WHALE.period * 0.83) % WHALE.period;
    const k = t / WHALE.seconds;
    giant.visible = k < 1;
    const angle = (k * 2 - 1) * WHALE_SWEEP;
    const { x, z, heading, radius, length } = WHALE;
    const level = height(x, z, time) * 0.6;
    giant.position.set(x, level - radius + 0.42, z);
    giant.rotation.set(angle, heading, 0);
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    // O sopro sai quando a cabeça passa pelo alto.
    const nose = angle + (0.33 * length) / radius;
    const blow = (t - 2.55) / 2.6;
    for (let i = 0; i < DROPS; i++) {
      const late = blow * 1.5 - (i / DROPS) * 0.5;
      const on = late > 0 && late < 1;
      // Sobe em leque, abre no alto e se desfaz.
      const rise = Math.sin(Math.min(1, late * 1.25) * Math.PI * 0.62);
      const drift = (((i * 7) % 5) - 2) * 0.42 * late + late * 0.3;
      const along = Math.sin(Math.min(0.45, nose)) * radius;
      const size = 0.2 + late * 0.55;
      spray.light(i, [x + sin * along + drift, level + 1.35 + rise * (1.2 + (i % 4) * 0.42), z + cos * along], [size, size], foam, on ? 0.3 * Math.sin(late * Math.PI) ** 0.7 : 0, true);
    }
    // Espuma em volta do dorso enquanto ele está fora da água.
    const out = smoothstep(k, 0.12, 0.3) * (1 - smoothstep(k, 0.8, 1.15));
    for (let i = 0; i < 5; i++) {
      const along = (i - 2) * 1.75;
      const calm = k < 1.4 ? 1 - Math.abs(i - 2) * 0.16 : 0;
      spray.light(DROPS + i, [x + sin * along, height(x + sin * along, z + cos * along, time) + 0.12, z + cos * along + 0.25], [1.9 + Math.sin(time * 1.6 + i) * 0.14, 1.25], foam, out * calm * 0.3);
    }
  };

  const leap = (time: number): void => {
    const lane = POD_LANES[Math.floor(time / POD_PERIOD) % POD_LANES.length]!;
    POD.forEach(({ late, x, z, high }, i) => {
      const k = ((time % POD_PERIOD) - 0.6 - late) / LEAP.seconds;
      const heading = LEAP.heading + lane.turn;
      const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
      const at = (s: number): readonly [number, number] => [x + lane.x + sin * s * LEAP.reach, z + lane.z + cos * s * LEAP.reach];
      const [px, pz] = at(k);
      const [y, out] = [Math.sin(k * Math.PI) * high - 0.45, k > -0.15 && k < 1.15];
      const pitch = -Math.atan2(Math.cos(k * Math.PI) * Math.PI * high, LEAP.reach) * 0.92;
      // O corpo está na beira da roda: recua o raio para o meio dele ficar no caminho.
      const r = DOLPHIN.radius;
      pod.place(i, px - sin * Math.sin(pitch) * r, out ? y - Math.cos(pitch) * r : -9, pz - cos * Math.sin(pitch) * r, heading, pitch);
      [0.1, 0.92].forEach((s, j) => {
        const age = (k - s) * LEAP.seconds;
        const [fx, fz] = at(s);
        const size = 0.5 + age * 0.9;
        spray.light(DROPS + 5 + i * 2 + j, [fx, height(fx, fz, time) + 0.14, fz], [size, size * 0.8], foam, age > 0 && age < 1.5 ? 0.85 * (1 - age / 1.5) : 0);
      });
    });
  };

  return {
    object: sceneGroup('open-sea', spot, giant, pod.mesh, sloop, sky, shade, ...gulls.meshes, spray.mesh),
    water: {
      center: spot.view, extent: 20, floor: () => -6, shallow: PALETTE.water.shallow, deep: 0x1a7eab, foam, fade: [1.5, 1.1], opacity: [0.45, 1],
      caustics: 0, glints: 0.42, swell: SWELL,
    },
    update(time) {
      breach(time);
      leap(time);
      // A vela cruza o horizonte sem pressa.
      const [sx, sz] = [-3.4 + Math.sin(time * 0.035) * 2.6, -12.6 + Math.sin(time * 0.05) * 0.5];
      sloop.position.set(sx, height(sx, sz, time) + 0.3, sz);
      sloop.rotation.set(Math.sin(time * 0.75) * 0.06, 0.75, 0.1 + Math.sin(time * 0.6) * 0.05);
      const wake = spray.count - 3;
      for (let i = 0; i < 3; i++) {
        const [wx, wz] = [sx - 0.95 - i * 0.5, sz - 1 - i * 0.55];
        spray.light(wake + i, [wx, height(wx, wz, time) + 0.1, wz], [0.55 + i * 0.14, 0.34], foam, 0.34 - i * 0.1);
      }
      sky.position.set(Math.sin(time * 0.04) * 1.6, Math.sin(time * 0.3) * 0.1, 0);
      shade.position.x = sky.position.x;
      for (let i = 0; i < gulls.meshes[0]!.count; i++) {
        const way = i % 2 ? -1 : 1;
        const a = time * 0.24 * way + i * 1.9;
        const r = 4.6 + (i % 3) * 1.5;
        // Batem asa por um tempo e planam no resto.
        const flap = Math.sin(time * 6.5 + i * 2) * 0.42 * smoothstep(Math.sin(time * 0.55 + i * 2.1), -0.2, 0.4) + 0.12;
        gulls.place(i, 1.4 + Math.cos(a) * r, 4 + (i % 2) * 0.7 + Math.sin(time * 0.6 + i) * 0.3, -1.4 + Math.sin(a) * r * 0.85, way > 0 ? -a : Math.PI - a, flap, 0.95);
      }
    },
  };
};
