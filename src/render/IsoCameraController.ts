import { MathUtils, OrthographicCamera, Vector3 } from 'three';
import { CAMERA } from '../config/camera';
import { baseViewHeight, clamp, clampToBounds, screenToGround, zoomAnchor, type Bounds, type Ground } from './cameraMath';

/** Câmera isométrica: arrastar move, roda/pinça dá zoom, teclado complementa. */
export class IsoCameraController {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private goal: Ground = { ...CAMERA.home };
  private current: Ground = { ...CAMERA.home };
  private goalZoom: number = CAMERA.zoom.initial;
  /** Até onde a câmera anda: a ilha ou, na pesca distante, só em volta do barco. */
  private bounds: Bounds = CAMERA.bounds;
  private zoomLevel: number = CAMERA.zoom.initial;
  private width = 1;
  private height = 1;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private readonly keys = new Set<string>();
  private readonly abort = new AbortController();
  /** Quanto o ponteiro andou desde que foi apertado, para separar clique de arrasto. */
  private travelled = 0;
  onTap: (clientX: number, clientY: number) => void = () => {};
  /** Diz se o ponteiro pegou algo da cena; nesse caso, arrastar chama `onDrag` e a câmera fica parada. */
  onGrab: (clientX: number, clientY: number) => boolean = () => false;
  onDrag: (clientX: number, clientY: number) => void = () => {};
  private grabbed = false;

  constructor(private readonly element: HTMLElement) {
    const options = { signal: this.abort.signal };
    element.addEventListener('pointerdown', this.onPointerDown, options);
    element.addEventListener('pointermove', this.onPointerMove, options);
    element.addEventListener('pointerup', this.onPointerUp, options);
    element.addEventListener('pointercancel', this.onPointerUp, options);
    element.addEventListener('wheel', this.onWheel, { ...options, passive: false });
    element.addEventListener('contextmenu', (e) => e.preventDefault(), options);
    window.addEventListener('keydown', this.onKeyDown, options);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), options);
    window.addEventListener('blur', () => this.keys.clear(), options);
  }

  get state(): { u: number; v: number; zoom: number } {
    return { ...this.goal, zoom: this.goalZoom };
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.apply();
  }

  zoomBy(factor: number, clientX?: number, clientY?: number): void {
    const next = clamp(this.goalZoom * factor, CAMERA.zoom.min, CAMERA.zoom.max);
    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.element.getBoundingClientRect();
      const offset = screenToGround(
        clientX - rect.left - rect.width / 2,
        clientY - rect.top - rect.height / 2,
        this.unitsPerPixel(this.goalZoom),
        CAMERA.elevation,
      );
      this.goal = clampToBounds(zoomAnchor(this.goal, offset, this.goalZoom, next), this.bounds);
    }
    this.goalZoom = next;
  }

  /** Enquadra um ponto da vila (usado pela pesca). */
  focus(u: number, v: number, zoom: number): void {
    this.bounds = CAMERA.bounds;
    this.goal = clampToBounds({ u, v }, CAMERA.bounds);
    this.goalZoom = clamp(zoom, CAMERA.zoom.min, CAMERA.zoom.max);
  }

  /** Vai de uma vez a um lugar longe da ilha e fica por lá até o próximo `focus` ou `reset`. */
  jump(u: number, v: number, zoom: number): void {
    const r = CAMERA.spotReach;
    this.bounds = { minU: u - r, maxU: u + r, minV: v - r, maxV: v + r };
    this.goal = { u, v };
    this.goalZoom = zoom;
    this.spot = { u, v, zoom };
    this.settle();
  }

  /** Volta de um lugar distante para a vila. */
  leave(): void {
    this.spot = null;
    this.reset();
    this.settle();
  }

  private spot: { u: number; v: number; zoom: number } | null = null;

  /** Chega ao destino sem passear até ele. */
  settle(): void {
    this.current = { ...this.goal };
    this.zoomLevel = this.goalZoom;
  }

  reset(): void {
    // Longe da vila, o centro é o lugar da visita.
    if (this.spot) {
      this.goal = { u: this.spot.u, v: this.spot.v };
      this.goalZoom = this.spot.zoom;
      return;
    }
    this.bounds = CAMERA.bounds;
    this.goal = { ...CAMERA.home };
    this.goalZoom = CAMERA.zoom.initial;
  }

  update(dt: number): void {
    this.applyKeyboard(dt);
    const d = CAMERA.damping;
    this.current.u = MathUtils.damp(this.current.u, this.goal.u, d, dt);
    this.current.v = MathUtils.damp(this.current.v, this.goal.v, d, dt);
    this.zoomLevel = MathUtils.damp(this.zoomLevel, this.goalZoom, d, dt);
    this.apply();
  }

  dispose(): void {
    this.abort.abort();
  }

  private viewHeight(zoom: number): number {
    return baseViewHeight(this.width / this.height, CAMERA.viewHeight, CAMERA.viewWidth) / zoom;
  }

  private unitsPerPixel(zoom: number): number {
    return this.viewHeight(zoom) / this.height;
  }

  /** Ponto do mundo no centro da tela e a maior distância visível a partir dele, no chão. */
  get view(): { target: Vector3; reach: number } {
    const halfH = this.viewHeight(this.zoomLevel) / 2;
    return { target: this.target.clone(), reach: Math.max(halfH * (this.width / this.height), halfH / Math.sin(CAMERA.elevation)) };
  }

  /** O enquadramento atual, de onde parte o voo para a primeira pessoa. */
  get framing(): { position: Vector3; target: Vector3; height: number } {
    return { position: this.camera.position, target: this.target, height: this.viewHeight(this.zoomLevel) };
  }

  private readonly target = new Vector3();

  private apply(): void {
    const halfH = this.viewHeight(this.zoomLevel) / 2;
    const halfW = halfH * (this.width / this.height);
    const cam = this.camera;
    cam.left = -halfW;
    cam.right = halfW;
    cam.top = halfH;
    cam.bottom = -halfH;
    cam.updateProjectionMatrix();

    const { azimuth: az, elevation: el, distance } = CAMERA;
    // (u, v) -> mundo: a vila é rotacionada pelo mesmo azimute da câmera.
    const { u, v } = this.current;
    const target = this.target.set(u * Math.cos(az) + v * Math.sin(az), 0, -u * Math.sin(az) + v * Math.cos(az));
    cam.position
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(distance)
      .add(target);
    cam.lookAt(target);
  }

  private pan(dx: number, dy: number): void {
    const move = screenToGround(dx, dy, this.unitsPerPixel(this.goalZoom), CAMERA.elevation);
    this.goal = clampToBounds({ u: this.goal.u - move.u, v: this.goal.v - move.v }, this.bounds);
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.element.setPointerCapture(e.pointerId);
    this.travelled = this.pointers.size === 0 ? 0 : Infinity;
    // Um segundo dedo solta a peça e vira pinça.
    this.grabbed = this.pointers.size === 0 && this.onGrab(e.clientX, e.clientY);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.element.classList.add('dragging');
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    const last = this.pointers.get(e.pointerId);
    if (!last) return;
    const next = { x: e.clientX, y: e.clientY };
    this.travelled += Math.hypot(next.x - last.x, next.y - last.y);
    if (this.grabbed) {
      // Um toque trêmulo não tira a peça do lugar.
      if (this.travelled >= 8) this.onDrag(e.clientX, e.clientY);
    } else if (this.pointers.size === 1) {
      this.pan(next.x - last.x, next.y - last.y);
    } else if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before > 0) this.zoomBy(after / before, (next.x + other.x) / 2, (next.y + other.y) / 2);
      this.pan((next.x - last.x) / 2, (next.y - last.y) / 2);
    }
    this.pointers.set(e.pointerId, next);
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    const wasDown = this.pointers.delete(e.pointerId);
    const { grabbed } = this;
    this.grabbed = false;
    if (wasDown && !grabbed && e.type === 'pointerup' && e.button === 0 && this.travelled < 8) this.onTap(e.clientX, e.clientY);
    if (this.pointers.size === 0) this.element.classList.remove('dragging');
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const pixels = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    this.zoomBy(Math.exp(-pixels * CAMERA.zoom.wheelSpeed), e.clientX, e.clientY);
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyR' || e.code === 'Home') this.reset();
    else this.keys.add(e.code);
  };

  private applyKeyboard(dt: number): void {
    const held = (...codes: string[]): number => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    const y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
    if (!x && !y) return;
    const step = (CAMERA.keyboardSpeed * dt) / this.goalZoom;
    this.goal = clampToBounds({ u: this.goal.u + x * step, v: this.goal.v + y * step }, this.bounds);
  }
}
