import type { SaveData } from '../../shared/save';
import { CAMERA } from '../config/camera';
import { DECORATING, decorationById } from '../config/decorations';
import { now } from '../core/clock';
import type { Store } from '../core/Store';
import type { DecorationsEntity } from '../entities/Decorations';
import { openAreas } from '../gameplay/areas';
import { buyRefusal, nearestSpot, nextSpot, snapSpot, spotRefusal, type DecorationRefusal, type Spot } from '../gameplay/decorating';
import type { SceneRenderer } from '../render/SceneRenderer';
import type { Dispatch } from './actions';

export interface DecoratingState extends Spot {
  id: string;
  /** Número da peça que está mudando de lugar; null para uma nova. */
  index: number | null;
  refusal: DecorationRefusal | null;
}

/** Posiciona um enfeite: o dedo arrasta a peça, e fora dela a câmera. Só o botão confirma. */
export class DecoratingController {
  private current: (Spot & { id: string; index: number | null }) | null = null;
  /** Distância entre o dedo e a peça: ela não pula para baixo dele. */
  private offset = { u: 0, v: 0 };
  private listener: (state: DecoratingState | null) => void = () => {};

  constructor(
    private readonly store: Store<SaveData>,
    private readonly dispatch: Dispatch,
    private readonly scene: DecorationsEntity,
    private readonly renderer: SceneRenderer,
  ) {
    renderer.controls.onGrab = (x, y) => this.grab(x, y);
    renderer.controls.onDrag = (x, y) => this.drag(x, y);
  }

  get state(): DecoratingState | null {
    const piece = this.current;
    if (!piece) return null;
    const save = this.store.get();
    return { ...piece, refusal: (piece.index === null ? buyRefusal(save, piece.id, now()) : null) ?? spotRefusal(save.decorations, piece.id, piece, piece.index, this.open) };
  }

  private get open() {
    return openAreas(this.store.get(), now());
  }

  onChange(listener: (state: DecoratingState | null) => void): void {
    this.listener = listener;
  }

  /** Começa a colocar uma peça nova, perto de onde a câmera está olhando. */
  start(id: string): void {
    if (!decorationById(id)) return;
    const { u, v } = this.renderer.controls.state;
    this.current = { id, index: null, ...nearestSpot(this.store.get().decorations, id, { u, v, rotation: 0 }, this.open) };
    this.approach();
    this.publish();
  }

  /** Pega uma peça que já está na vila. */
  edit(index: number): void {
    const piece = this.store.get().decorations[index];
    if (!piece || !decorationById(piece.id)) return;
    this.current = { ...piece, index };
    this.approach();
    this.publish();
  }

  turn(): void {
    if (!this.current) return;
    const turned = { ...this.current, rotation: (this.current.rotation + DECORATING.turn) % (Math.PI * 2) };
    // A cerquinha gira sem se soltar da vizinha: é assim que se faz um canto.
    this.current = turned.id === 'fence' ? { ...turned, ...snapSpot(this.store.get().decorations, turned.id, turned, turned.index, this.open) } : turned;
    this.publish();
  }

  /** Toque no chão leva a peça até lá. */
  tap(x: number, y: number): void {
    const ground = this.renderer.groundAt(x, y);
    if (ground) this.moveTo(ground.u, ground.v);
  }

  /** Confirma o lugar. Uma peça nova já deixa a próxima cópia na mão, enquanto der para comprar. */
  confirm(): DecorationRefusal | null {
    const piece = this.current;
    if (!piece) return null;
    const spot = { u: piece.u, v: piece.v, rotation: piece.rotation };
    // A peça antiga volta a aparecer antes de a cena receber o lugar novo.
    this.scene.hide(null);
    const { save, refusal } = piece.index === null ? this.dispatch('placeDecoration', piece.id, spot) : this.dispatch('moveDecoration', piece.index, spot);
    if (refusal) {
      this.publish();
      return refusal;
    }
    this.current = piece.index === null && !buyRefusal(save, piece.id, now()) ? { ...piece, ...nextSpot(save.decorations, piece.id, piece, this.open) } : null;
    this.publish();
    return null;
  }

  /** Devolve a peça escolhida e as moedas dela. */
  giveBack(): number {
    const index = this.current?.index;
    if (index === null || index === undefined) return 0;
    this.current = null;
    this.scene.hide(null);
    const { coins } = this.dispatch('returnDecoration', index);
    this.publish();
    return coins;
  }

  stop(): void {
    if (!this.current) return;
    this.current = null;
    this.publish();
  }

  /** De longe a peça fica menor que o dedo. */
  private approach(): void {
    const { zoom } = this.renderer.controls.state;
    const { u, v } = this.current!;
    this.renderer.controls.focus(u, v + DECORATING.lift / Math.max(zoom, DECORATING.minZoom), Math.min(CAMERA.zoom.max, Math.max(zoom, DECORATING.minZoom)));
  }

  private grab(x: number, y: number): boolean {
    if (!this.current) return false;
    const at = this.renderer.groundToScreen(this.current.u, this.current.v, 0.6);
    if (Math.hypot(at.x - x, at.y - y) > DECORATING.grabPx) return false;
    const ground = this.renderer.groundAt(x, y);
    if (!ground) return false;
    this.offset = { u: this.current.u - ground.u, v: this.current.v - ground.v };
    return true;
  }

  private drag(x: number, y: number): void {
    const ground = this.renderer.groundAt(x, y);
    if (ground) this.moveTo(ground.u + this.offset.u, ground.v + this.offset.v);
  }

  private moveTo(u: number, v: number): void {
    const piece = this.current;
    if (!piece) return;
    const spot = snapSpot(this.store.get().decorations, piece.id, { u, v, rotation: piece.rotation }, piece.index, this.open);
    if (spot.u === piece.u && spot.v === piece.v) return;
    this.current = { ...piece, ...spot };
    this.publish();
  }

  private publish(): void {
    const state = this.state;
    this.scene.hide(state?.index ?? null);
    this.scene.preview(state && { ...state, ok: !state.refusal });
    this.listener(state);
  }
}
