import {
  Color,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PCFShadowMap,
  Raycaster,
  Scene,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { PALETTE } from '../config/palette';
import { LIGHTING, RENDER } from '../config/render';
import type { Entity } from '../entities/Entity';
import { IsoCameraController } from './IsoCameraController';

/** Dono do WebGL: renderer, luzes, câmera e loop de animação. */
export class SceneRenderer {
  readonly controls: IsoCameraController;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly timer = new Timer();
  private readonly entities: Entity[] = [];
  private readonly resizeObserver: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = RENDER.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scene.background = new Color(PALETTE.water.deep);
    this.addLights();
    this.controls = new IsoCameraController(canvas);
    this.timer.connect(document);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  private readonly frameListeners: ((dt: number) => void)[] = [];

  onFrame(listener: (dt: number) => void): void {
    this.frameListeners.push(listener);
  }

  add(entity: Entity): void {
    this.entities.push(entity);
    this.scene.add(entity.object);
  }

  start(): void {
    this.renderer.setAnimationLoop((timestamp) => {
      this.timer.update(timestamp);
      const dt = Math.min(this.timer.getDelta(), RENDER.maxDeltaSeconds);
      const time = this.timer.getElapsed();
      for (const entity of this.entities) entity.update?.(dt, time);
      for (const listener of this.frameListeners) listener(dt);
      this.controls.update(dt);
      this.renderer.render(this.scene, this.controls.camera);
    });
  }

  /** Primeiro objeto sob o ponto da tela, entre os candidatos. */
  pick(clientX: number, clientY: number, candidates: Object3D[]): Object3D | null {
    const rect = this.canvas.getBoundingClientRect();
    const point = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
    const ray = new Raycaster();
    ray.setFromCamera(point, this.controls.camera);
    return ray.intersectObjects(candidates, false)[0]?.object ?? null;
  }

  /** Posição na tela do centro de um objeto. */
  toScreen(object: Object3D): { x: number; y: number } {
    const p = object.getWorldPosition(new Vector3()).project(this.controls.camera);
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
  }

  get stats(): { drawCalls: number; triangles: number; frames: number } {
    const { render } = this.renderer.info;
    return { drawCalls: render.calls, triangles: render.triangles, frames: render.frame };
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.timer.dispose();
    this.renderer.dispose();
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.maxPixelRatio));
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.controls.resize(clientWidth, clientHeight);
  }

  private addLights(): void {
    this.scene.add(new HemisphereLight(LIGHTING.sky, LIGHTING.ground, LIGHTING.hemisphereIntensity));
    const sun = new DirectionalLight(LIGHTING.sun, LIGHTING.sunIntensity);
    sun.position.set(...LIGHTING.sunPosition);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(RENDER.shadowMapSize);
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -RENDER.shadowExtent;
    cam.right = cam.top = RENDER.shadowExtent;
    cam.far = RENDER.shadowFar;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);
  }
}
