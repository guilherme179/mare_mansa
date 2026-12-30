import { BufferAttribute, BufferGeometry, Color, Group, Line, LineBasicMaterial, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAST } from '../../config/fishing';
import { PALETTE } from '../../config/palette';
import { ahead, spotOf, type FishingSpot } from '../../config/seaSpots';
import type { RegionId } from '../../data/fish';
import { FISH_PATTERNS, patternOf, type FishPattern } from '../../data/fishPatterns';
import { isAim, type AnglingState } from '../../gameplay/fishing';
import type { EyeCamera } from '../../render/EyeCamera';
import { ShapeBuilder } from '../../render/ShapeBuilder';
import { waveHeight } from '../../world/waves';
import type { Entity } from '../Entity';
import { createFisher } from './fisher';
import { createFish, fishGeometry, type FishMesh } from './fishModel';
import { approach, dipOf, fight } from './fishMoves';
import { createRod, type RodPose } from './rod';
import { createSplash } from './splash';

export interface FishingStage extends Entity {
  /** Prepara o lugar: de onde se lança, os peixes que moram ali e a cor da água sobre eles. */
  setPlace(region: RegionId, water: number): void;
  /** Um quadro da pesca. Vem depois da câmera, porque a vara fica presa a ela. */
  play(state: AnglingState | null, eye: EyeCamera, dt: number, time: number): void;
}

const MATES = 3;
/** Os peixes são maiores que a verdade: a sardinha precisa ser vista a seis metros, no celular. */
const GRAND = 1.4;
const LINE_POINTS = 14;
/** Segundos do salto, da água até a frente dos olhos. */
export const LEAP_SECONDS = 0.95;
/** A linha só sai da ponta quando a vara chega na frente. */
const RELEASE = 0.13;

/** Segundos da vara subindo para a vista, e descendo quando é guardada. */
const [RAISE, LOWER] = [0.5, 0.22];
/** Em que ponto do mergulho da câmera as mãos começam a subir: com o boneco já fora de vista, para não haver duas varas. */
const HANDS_AT = 0.9;
/** Segundos entre um lance e outro: o peixe vai para o cesto, ou a linha vazia volta. */
const REWIND = 0.45;
/** A menos disto da câmera, o boneco some: já se vê pelos olhos dele. */
const INSIDE = 3.3;
const UP = new Vector3(0, 1, 0);
const [PLAIN, GOLD] = [new Color(0xffffff), new Color(0xffc93d)];

/** Faixa do alvo. O contorno escuro o separa da água clara do recife. */
function band(inner: number, outer: number, hex: number): BufferGeometry {
  const g = new RingGeometry(inner, outer, 40);
  const color = new Color(hex);
  g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: g.getAttribute('position').count }, () => color.toArray()).flat()), 3));
  return g;
}

interface Swimmer {
  mesh: FishMesh;
  at: Vector3;
  heading: number;
  pattern: FishPattern | null;
}

/** Tudo o que se vê na pesca em primeira pessoa: vara, linha, boia, peixes e respingos. */
export function createFishingStage(lift: (u: number, v: number, time: number) => number, deck: () => Object3D | null = () => null): FishingStage {
  const object = new Group();
  object.name = 'fishing-stage';
  const group = new Group();
  group.name = 'fishing-water';
  const fisher = createFisher();
  object.add(group, fisher.object);
  group.visible = false;
  const rod = createRod();
  const splash = createSplash();
  const float = new ShapeBuilder()
    .sphere(0.15, PALETTE.red, { scale: [1, 0.95, 1] })
    .cylinder(0.112, 0.142, 0.075, PALETTE.white, { at: [0, 0.09, 0] }, 16)
    .cylinder(0.016, 0.016, 0.2, PALETTE.iron, { at: [0, 0.21, 0] }, 6)
    .sphere(0.034, PALETTE.yellow, { at: [0, 0.32, 0] })
    .build('bobber');
  float.receiveShadow = false;
  const line = new Line(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array((LINE_POINTS + 1) * 3), 3)), new LineBasicMaterial({ color: PALETTE.white, transparent: true, opacity: 0.85 }));
  line.name = 'line';
  line.frustumCulled = false;
  line.renderOrder = 4;

  const swimmer = (): Swimmer => ({ mesh: createFish(), at: new Vector3(), heading: 0, pattern: null });
  const hero = swimmer();
  const mates = Array.from({ length: MATES }, swimmer);
  hero.mesh.name = 'hero-fish';
  /** Onde a boia vai cair, enquanto se dá força. */
  const mark = new Mesh(
    mergeGeometries([band(0.34, 0.41, 0xffffff), band(0.41, 0.45, 0x0d3f52), band(0.31, 0.34, 0x0d3f52), band(0, 0.1, 0xffffff), band(0.1, 0.13, 0x0d3f52)]).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
  mark.name = 'cast-mark';
  mark.renderOrder = 3;
  group.add(float, line, mark, splash.object, hero.mesh, ...mates.map((m) => m.mesh));

  const shapes = new Map<string, BufferGeometry>();
  const dress = (fish: Swimmer, pattern: FishPattern): void => {
    if (fish.pattern === pattern) return;
    fish.pattern = pattern;
    let shape = shapes.get(pattern.id);
    if (!shape) shapes.set(pattern.id, (shape = fishGeometry(pattern)));
    fish.mesh.geometry = shape;
  };

  let region: RegionId = 'costa-rasa';
  let spot: FishingSpot = spotOf(region);
  let locals = FISH_PATTERNS.filter((p) => p.region === region);
  /** Distância da boia até quem pesca, definida pela força do lance. */
  let distance = 5;
  let side: 1 | -1 = 1;
  let phase = '';
  let since = 0;
  let untilSplash = 0;
  let nibbled = false;
  /** De onde veio a mira: do peixe pescado, da linha vazia ou de casa. */
  let after = '';
  let raised = 0;
  let appeared = 0;
  let grown = 1;
  const drift = new Vector3();
  /** Onde o anzol está preso, a partir da mordida: o peixe inteiro pende deste ponto. */
  const hook = new Vector3();
  /** Lado para o qual o peixe corre na briga: -1 ou 1, para ele estar sempre mais de perfil que de frente. */
  let run = 0;
  let lastSide = 0;
  const [tip, target, leftTip, from, mouth, held, dir] = Array.from({ length: 7 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
  const level = (u: number, v: number, time: number): number => waveHeight(u, v, time) + lift(u, v, time);

  /** Vira o peixe para onde ele nadou, sem dar trancos. */
  const face = (fish: Swimmer, du: number, dv: number, dt: number, speed = 7): void => {
    if (Math.hypot(du, dv) < 1e-5) return;
    const wanted = Math.atan2(du, dv);
    fish.heading += Math.atan2(Math.sin(wanted - fish.heading), Math.cos(wanted - fish.heading)) * Math.min(1, dt * speed);
  };
  /** `effort` 0 é um passeio, 1 é um peixe brigando. */
  const draw = (fish: Swimmer, surface: number, dt: number, effort: number, fade = 1): void => {
    const { mesh, at } = fish;
    mesh.visible = fade > 0.01;
    mesh.position.copy(at);
    mesh.rotation.set(0, fish.heading, 0, 'YXZ');
    mesh.scale.setScalar(fish.pattern!.length * GRAND);
    mesh.swim.phase.value += dt * MathUtils.lerp(7, 24, effort) / Math.sqrt(fish.pattern!.length);
    mesh.swim.bend.value = MathUtils.lerp(0.055, 0.11, effort);
    mesh.swim.level.value = surface;
    mesh.swim.fade.value = fade;
  };

  /** Do meio do corpo até a boca. */
  const toMouth = (fish: Swimmer, out: Vector3): Vector3 => out.set(0, 0, 0.5 * fish.mesh.scale.z).applyEuler(fish.mesh.rotation);
  /** Prende a boca no anzol, com o corpo já virado para onde deve estar. */
  const hang = (fish: Swimmer): void => {
    fish.at.copy(hook).sub(toMouth(fish, mouth));
    fish.mesh.position.copy(fish.at);
  };

  const swimMates = (state: AnglingState, dt: number, time: number, schooling: boolean): void => {
    const calm = isAim(state) || state.phase === 'casting' || state.phase === 'waiting';
    mates.forEach((mate, i) => {
      const a = time * (0.32 + i * 0.05) + i * 2.1;
      const r = 1.3 + i * 0.55;
      const [u, v] = schooling
        ? [hero.at.x + Math.sin(i * 2.4 + 0.6) * 0.75, hero.at.z + Math.cos(i * 2.4 + 0.6) * 0.75]
        : ahead(spot, distance + 2.4 + Math.sin(a) * r * 0.7 + (calm ? 0 : 7), (Math.cos(a) * r + (i - 1) * 1.6) * (calm ? 1 : 2.4));
      const [pu, pv] = [mate.at.x, mate.at.z];
      const surface = level(mate.at.x, mate.at.z, time);
      mate.at.x = MathUtils.damp(mate.at.x, u, schooling ? 2.6 : 0.9, dt);
      mate.at.z = MathUtils.damp(mate.at.z, v, schooling ? 2.6 : 0.9, dt);
      mate.at.y = surface - 0.62 - i * 0.16;
      face(mate, mate.at.x - pu, mate.at.z - pv, dt, 4);
      const away = Math.hypot(mate.at.x - spot.eye[0], mate.at.z - spot.eye[2]);
      draw(mate, surface, dt, calm ? 0.1 : 0.7, 0.85 * (1 - MathUtils.smoothstep(away, distance + 5, distance + 8)));
    });
  };

  /** Outro peixe do mesmo mar, para o fundo não ficar vazio; no cardume, os irmãos de quem vai morder. */
  const company = (main: FishPattern | null): void => {
    const others = locals.filter((p) => p !== main && p.length < 1.8);
    mates.forEach((mate, i) => dress(mate, main?.approach === 'cardume' ? main : others[i % others.length] ?? locals[0]!));
  };

  const begin = (state: AnglingState, before: string): void => {
    since = 0;
    if (state.phase === 'aiming') {
      nibbled = false;
      after = before;
      if (before === '' || before === 'travel') {
        company(null);
        mates.forEach((mate, i) => {
          const [u, v] = ahead(spot, distance + 2 + i, (i - 1) * 2);
          mate.at.set(u, -0.7, v);
        });
      }
    } else if (state.phase === 'casting') {
      const pattern = patternOf(state.species.id);
      dress(hero, pattern);
      company(pattern);
      distance = MathUtils.lerp(...spot.reach, state.power);
      side = Math.sin(state.biteDelay * 91) > 0 ? 1 : -1;
    } else if (state.phase === 'bite') {
      hook.copy(hero.at).add(toMouth(hero, mouth));
      // Quem veio da direita está virado para a esquerda.
      run = -side;
      lastSide = 0;
    }
    from.copy(hero.at);
    drift.copy(float.position);
  };

  /** O boneco de pé no lugar da pesca, balançando com o barco. */
  const stand = (state: AnglingState | null, eye: EyeCamera, dt: number, time: number): void => {
    const { object: body } = fisher;
    const boat = deck();
    body.position.set(...spot.stand);
    body.rotation.set(0, spot.heading, 0);
    if (boat) {
      boat.updateMatrix();
      body.position.applyMatrix4(boat.matrix);
      body.rotation.set(boat.rotation.x * 0.6, spot.heading, boat.rotation.z * 0.6);
    }
    const near = eye.active && group.worldToLocal(dir.copy(eye.camera.position)).distanceTo(body.position) < INSIDE;
    body.visible = (!!state || eye.active) && !near;
    appeared = state || eye.active ? Math.min(1, appeared + dt / 0.35) : 0;
    const k = appeared - 1;
    body.scale.setScalar(Math.max(0.01, 1 + 2.7 * k ** 3 + 1.7 * k ** 2));
    fisher.pose(MathUtils.smoothstep(eye.blend, 0.05, 0.6), time);
  };

  /** Da ponta da vara até a boia, e dela até `end`: a boca, quando há peixe. */
  const string = (sag: number, end: Vector3): void => {
    const position = line.geometry.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < LINE_POINTS; i++) {
      const t = i / (LINE_POINTS - 1);
      dir.lerpVectors(tip, target, t);
      position.setXYZ(i, dir.x, dir.y - Math.sin(t * Math.PI) * sag, dir.z);
    }
    position.setXYZ(LINE_POINTS, end.x, end.y, end.z);
    position.needsUpdate = true;
  };

  return {
    object,
    setPlace(next, water) {
      region = next;
      spot = spotOf(region);
      locals = FISH_PATTERNS.filter((p) => p.region === region);
      distance = MathUtils.lerp(...spot.reach, 0.5);
      for (const fish of [hero, ...mates]) fish.mesh.swim.water.value.setHex(water).multiplyScalar(0.42);
      splash.clear();
      phase = '';
    },
    play(given, eye, dt, time) {
      stand(given, eye, dt, time);
      const entered = eye.active && eye.blend > HANDS_AT && !fisher.object.visible;
      raised = MathUtils.clamp(raised + (given && entered ? dt / RAISE : -dt / LOWER), 0, 1);
      // No fim do mergulho a vara já está subindo, antes de a mira valer.
      const state: AnglingState | null = given?.phase === 'travel' ? (entered ? { ...given, phase: 'aiming' } : null) : given;
      const shown = !!state && eye.active;
      group.visible = shown;
      if (rod.object.parent !== eye.hands) eye.hands.add(rod.object);
      rod.object.visible = raised > 0;
      if (!shown) {
        phase = '';
        hero.mesh.visible = false;
        rod.fit(eye.camera.aspect, raised);
        rod.pose({ pitch: 0.62, yaw: 0.02, bend: 0.1 }, dt, 9);
        return;
      }
      if (state.phase !== phase) {
        const before = phase;
        phase = state.phase;
        begin(state, before);
      }
      since += dt;
      splash.update(dt);
      rod.fit(eye.camera.aspect, raised);

      const [bu, bv] = ahead(spot, distance);
      const water = level(bu, bv, time);
      const pose: RodPose = { pitch: 0.62 + Math.sin(time * 1.3) * 0.015, yaw: 0.02, bend: 0.1 };
      let stiffness = 9;
      let sag = 0.25;
      let nibble = 0;
      let turning = 0;
      let glance = { yaw: 0, pitch: 0, zoom: 0 };
      float.visible = true;
      mark.visible = false;
      /** Alvo na água, a tantos metros. */
      const aimAt = (metres: number, opacity: number, sweet: boolean): void => {
        const [u, v] = ahead(spot, metres);
        mark.visible = opacity > 0.01;
        mark.position.set(u, level(u, v, time) + 0.05, v);
        mark.scale.setScalar(sweet ? 1.25 + Math.sin(time * 18) * 0.08 : 1);
        mark.material.color.copy(sweet ? GOLD : PLAIN);
        mark.material.opacity = opacity;
      };
      const rewind = isAim(state) && (after === 'caught' || after === 'escaped') ? Math.min(1, since / REWIND) : 1;

      if (isAim(state)) {
        // Olha para as mãos enquanto elas sobem.
        glance.pitch = -0.09 * (1 - raised);
        if (after === 'escaped' && rewind < 1) turning = 2.6;
        if (after === 'caught' && rewind < 1) {
          // O peixe vai para o cesto, aos pés de quem pesca.
          group.worldToLocal(eye.camera.localToWorld(held.set(-0.25, -1.7, -1.3)));
          hero.at.lerpVectors(from, held, rewind * rewind);
          draw(hero, level(hero.at.x, hero.at.z, time), dt, 0.8);
          hero.mesh.scale.setScalar(grown * (1 - rewind * 0.25));
          hero.mesh.rotation.x = MathUtils.lerp(-0.38, 0.9, rewind);
        } else hero.mesh.visible = false;
        if (state.charging) {
          const sweet = state.power >= CAST.sweet;
          // O corpo vai junto para trás, e a vara treme quando a força está no ponto.
          Object.assign(pose, { pitch: MathUtils.lerp(1, 2.05, state.power) + (sweet ? Math.sin(time * 40) * 0.02 : 0), bend: -0.3 * state.power });
          glance = { yaw: 0, pitch: 0.05 * state.power, zoom: -0.7 * state.power };
          aimAt(MathUtils.lerp(...spot.reach, state.power), 0.55 + state.power * 0.4, sweet);
        }
      } else if (state.phase === 'casting') {
        const whip = state.elapsed < 0.22;
        Object.assign(pose, { pitch: whip ? 0.12 : 0.42, bend: whip ? 0.55 : 0.05 });
        stiffness = whip ? 24 : 7;
        // Os olhos sobem com a boia e descem com ela até a água.
        const k = state.elapsed / state.flight;
        glance = { yaw: 0, pitch: Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.11, zoom: k * 0.5 };
        aimAt(distance, 0.8 * (1 - k), state.power >= CAST.sweet);
        sag = 0.1 + k * 0.45;
      } else if (state.phase === 'waiting') {
        pose.pitch = 0.42;
        glance.zoom = 0.4;
        // Duas voltas na manivela tiram a folga da linha.
        turning = since < 0.6 ? 1.7 : 0;
        sag = MathUtils.lerp(0.55, 0.25, Math.min(1, since / 0.6));
      }
      else if (state.phase === 'bite') {
        Object.assign(pose, { pitch: 0.36 + Math.sin(time * 31) * 0.03, bend: 0.75 });
        glance.zoom = 0.95;
        sag = 0;
      }

      // O peixe da vez.
      if (state.phase === 'waiting') {
        const visit = approach(hero.pattern!.approach, state.biteDelay - state.elapsed, hero.pattern!.length * GRAND, side);
        const [u, v] = ahead(spot, distance + visit.z, visit.x);
        const [pu, pv] = [hero.at.x, hero.at.z];
        const surface = level(u, v, time);
        hero.at.set(u, surface + visit.y - 0.1, v);
        if (visit.t > 0.7) face(hero, bu - u, bv - v, dt, 6);
        else if (visit.t > 0.01) face(hero, u - pu, v - pv, dt, 12);
        else hero.heading = Math.atan2(bu - u, bv - v);
        draw(hero, surface, dt, 0.15 + visit.nibble * 0.4, visit.hidden ? 0 : MathUtils.smoothstep(visit.t, 0, 0.16));
        ({ nibble } = visit);
        if (nibble > 0.6 && !nibbled) splash.ring(bu, water, bv, 0.35);
        nibbled = nibble > 0.6;
        pose.bend += nibble * 0.12;
      } else if (state.phase === 'bite') {
        if (since === dt) splash.burst(bu, water, bv, 0.7);
        if ((untilSplash -= dt) <= 0) {
          untilSplash = 0.22;
          splash.burst(hero.at.x, water, hero.at.z, 0.25);
        }
        // A boca fica logo abaixo da boia, que afunda com ela; o corpo se debate em volta.
        const pull = 1 - Math.exp(-14 * dt);
        hook.lerp(dir.set(bu, water - 0.36 + Math.sin(time * 26) * 0.05, bv), pull);
        draw(hero, water, dt, 1);
        hero.mesh.rotation.y += Math.sin(time * 19) * 0.22;
        hero.mesh.rotation.x = 0.1;
        hang(hero);
      } else if (state.phase === 'reeling') {
        const pull = fight(state.fishPos, state.progress, distance);
        const [u, v] = ahead(spot, pull.distance, pull.side);
        const [pu, pv] = [hook.x, hook.z];
        hook.x = MathUtils.damp(hook.x, u, 7, dt);
        hook.z = MathUtils.damp(hook.z, v, 7, dt);
        const surface = level(hook.x, hook.z, time);
        const leap = Math.max(0, Math.sin(time * 2.3 + side)) ** 6;
        hook.y = MathUtils.damp(hook.y, surface - 0.1 + leap * 0.2, 10, dt);
        // A linha puxa pela boca: a cabeça vem para quem pesca, e o corpo fica de lado conforme a corrida.
        const drifting = (pull.side - lastSide) / Math.max(dt, 1e-3);
        lastSide = pull.side;
        if (Math.abs(drifting) > 0.35) run = Math.sign(drifting);
        const [ou, ov] = ahead({ ...spot, eye: [0, 0, 0] }, -0.36, run);
        face(hero, ou, ov, dt, 9);
        const speed = Math.hypot(hook.x - pu, hook.z - pv) / Math.max(dt, 1e-3);
        draw(hero, surface, dt, 0.7 + Math.min(0.3, speed * 0.1));
        hero.mesh.rotation.y += Math.sin(time * 12) * 0.1;
        hero.mesh.rotation.x = -0.16;
        hang(hero);
        if ((untilSplash -= dt) <= 0) {
          untilSplash = 0.5 - Math.min(0.28, speed * 0.12);
          // A espuma é do corpo se debatendo; a boca fica à vista.
          splash.burst(hero.at.x, surface, hero.at.z, 0.3 + Math.min(0.5, speed * 0.2));
        }
        const yaw = Math.atan2(pull.side, pull.distance);
        Object.assign(pose, { pitch: 0.86 + (state.inside ? 0.1 : -0.06), yaw: yaw * 0.7, bend: (state.inside ? 0.85 : 1.15) + Math.sin(time * 23) * 0.03 });
        glance = { yaw: yaw * 0.45, pitch: 0, zoom: 0.35 };
        turning = state.inside ? 2.6 : 0.4;
        sag = 0;
      } else if (state.phase === 'caught') {
        if (since === dt) splash.burst(hero.at.x, level(hero.at.x, hero.at.z, time), hero.at.z, 1);
        const k = Math.min(1, since / LEAP_SECONDS);
        const upright = eye.camera.aspect < 1;
        const length = hero.pattern!.length * GRAND;
        // Tamanho de foto: os pequenos chegam perto, os gigantes cabem na tela.
        const tall = Math.max(...hero.pattern!.body.map(([, up, down]) => up + down));
        const size = Math.min(MathUtils.clamp(length, 0.85, upright ? 0.95 : 1.4), 0.5 / tall);
        held.set(upright ? -0.16 : -0.24, upright ? 0.4 : 0.36, -2.1);
        group.worldToLocal(eye.camera.localToWorld(held));
        const ease = MathUtils.smootherstep(k, 0, 1);
        hero.at.lerpVectors(from, held, ease);
        hero.at.y += Math.sin(k * Math.PI) * 0.55;
        // De frente para a vara: a linha sai da boca sem passar por cima da cabeça.
        const heading = spot.heading - Math.PI / 2 + Math.sin(time * 1.7) * 0.3 + (1 - k) * 5;
        hero.heading = heading;
        draw(hero, level(hero.at.x, hero.at.z, time), dt, k < 1 ? 1 : 0.35 + 0.35 * Math.max(0, Math.sin(time * 2.1)));
        grown = MathUtils.lerp(length, size, ease);
        hero.mesh.scale.setScalar(grown);
        hero.mesh.rotation.x = -0.38 * ease + Math.sin(time * 2.4) * 0.04;
        Object.assign(pose, { pitch: 1.15, bend: 0.5, yaw: upright ? 0.12 : 0.05 });
        glance.pitch = 0.06 * ease;
        sag = 0;
      } else if (state.phase === 'escaped') {
        const fade = 1 - MathUtils.smoothstep(since, 0.35, 1.2);
        if (since === dt && hero.mesh.visible) splash.burst(hero.at.x, level(hero.at.x, hero.at.z, time), hero.at.z, state.reason === 'lost' ? 0.9 : 0.4);
        const [du, dv] = ahead({ ...spot, eye: [0, 0, 0] }, 1, side * 0.9);
        hero.at.x += du * dt * 4.5;
        hero.at.z += dv * dt * 4.5;
        hero.at.y -= dt * 0.45;
        face(hero, du, dv, dt, 14);
        if (hero.mesh.visible) draw(hero, level(hero.at.x, hero.at.z, time), dt, 1, fade);
        pose.pitch = 0.7;
      }

      const schooling = state.phase === 'waiting' && hero.pattern!.approach === 'cardume' && state.biteDelay - state.elapsed > 1.3 && hero.mesh.visible;
      swimMates(state, dt, time, schooling);
      eye.look(glance.yaw, glance.pitch, glance.zoom);
      rod.reel(turning);
      rod.pose(pose, dt, stiffness);
      rod.object.updateWorldMatrix(true, true);
      group.worldToLocal(rod.tip(tip));

      // A boia: pendurada na ponta, voando, na água ou à frente do peixe.
      if (isAim(state)) {
        // Balança como pêndulo quando a vara acaba de subir.
        const swing = Math.exp(-since * 2.6) * Math.sin(since * 8.5) * 0.13;
        float.position.set(tip.x + Math.sin(time * 2) * 0.02 + swing, tip.y - 0.42 + Math.abs(swing) * 0.25, tip.z + swing * 0.6);
        if (after === 'escaped' && rewind < 1) {
          const k = MathUtils.smoothstep(rewind, 0, 1);
          float.position.lerp(drift, 1 - k);
          float.position.y += Math.sin(k * Math.PI) * 0.35;
        }
      }
      else if (state.phase === 'casting') {
        const k = (state.elapsed - RELEASE) / (state.flight - RELEASE);
        if (k <= 0) leftTip.copy(tip);
        const t = MathUtils.clamp(k, 0, 1);
        float.position.set(bu, water, bv).lerp(leftTip, 1 - t);
        float.position.y += Math.sin(t * Math.PI) * (0.7 + state.power * 1.1);
        if (k <= 0) float.position.y -= 0.25;
      } else if (state.phase === 'reeling') {
        // Encostada nos lábios, do lado de quem puxa.
        const [du, dv] = [spot.eye[0] - hook.x, spot.eye[2] - hook.z];
        const near = 0.13 / Math.hypot(du, dv);
        float.position.set(hook.x + du * near, hook.y + 0.13 + dipOf(state, 0, time) * 0.3, hook.z + dv * near);
      } else if (state.phase === 'caught') {
        // Pendurada na linha, um palmo acima da boca.
        hook.copy(hero.at).add(toMouth(hero, mouth));
        float.position.copy(tip).sub(hook).setLength(0.24).add(hook);
      } else if (state.phase === 'escaped') {
        float.position.x = MathUtils.damp(float.position.x, bu, 2, dt);
        float.position.z = MathUtils.damp(float.position.z, bv, 2, dt);
        float.position.y = level(float.position.x, float.position.z, time) + 0.02;
      } else {
        // Afunda ao cair, volta e ainda sobe e desce um pouco.
        const plunge = state.phase === 'waiting' ? -0.2 * Math.exp(-since * 3.4) * Math.cos(since * 11) : 0;
        float.position.set(bu, water + 0.03 + dipOf(state, nibble, time) + plunge, bv);
      }
      // Pendurada perto dos olhos ela pareceria enorme: cresce no voo, para ser vista de longe.
      float.scale.setScalar(isAim(state) ? (after === 'escaped' ? MathUtils.lerp(1, 0.45, rewind) : 0.45 * rewind) : state.phase === 'casting' ? MathUtils.lerp(0.45, 1, Math.min(1, state.elapsed / state.flight)) : state.phase === 'caught' ? MathUtils.lerp(1, 0.4, Math.min(1, since / LEAP_SECONDS)) : 1);
      const hooked = state.phase === 'reeling' || state.phase === 'caught';
      // Esticada, a boia aponta para a vara.
      if (hooked) float.quaternion.setFromUnitVectors(UP, dir.copy(tip).sub(float.position).normalize());
      else float.rotation.set(Math.sin(time * 1.9) * 0.1, 0, Math.sin(time * 1.4) * 0.12);
      if (state.phase === 'waiting' && since === dt) splash.burst(bu, water, bv, 0.35 + state.power * 0.35);

      target.set(0, 0.32 * float.scale.y, 0).applyQuaternion(float.quaternion).add(float.position);
      string(isAim(state) ? 0 : sag, hooked || state.phase === 'bite' ? hook : float.position);
    },
  };
}
