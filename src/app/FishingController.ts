import { CAMERA } from '../config/camera';
import { isFarSea } from '../config/seaSpots';
import type { Store } from '../core/Store';
import type { SaveData } from '../../shared/save';
import type { BobberEntity } from '../entities/Bobber';
import { luckNow, pickSpecies, receiveCatch, type Catch, type Random } from '../gameplay/catch';
import { castLine, catchOf, stepFishing, type FishingState } from '../gameplay/fishing';
import { currentSea } from '../gameplay/seas';
import { activeBait, consumeBait } from '../gameplay/shop';
import { levelFromXp } from '../gameplay/progression';
import { tutorialBarBonus } from '../gameplay/tutorial';
import { upgradeBonus } from '../gameplay/upgrades';
import type { IsoCameraController } from '../render/IsoCameraController';

export interface FishingOutcome {
  caught: Catch;
  xp: number;
  isNew: boolean;
  /** Mais pesado que todos os anteriores da espécie. */
  isRecord: boolean;
}

export type FishingListener = (state: FishingState | null, outcome: FishingOutcome | null) => void;

/** Liga a máquina de estados da pesca ao loop, à cena, ao save e à interface. */
export class FishingController {
  private current: FishingState | null = null;
  private outcome: FishingOutcome | null = null;
  private holding = false;
  private pressed = false;
  private listener: FishingListener = () => {};
  /** Mar distante onde a cena está agora. */
  private away: string | null = null;

  constructor(
    private readonly store: Store<SaveData>,
    private readonly bobber: BobberEntity,
    private readonly camera: IsoCameraController,
    private readonly random: Random = Math.random,
    private readonly observe: (state: FishingState | null) => void = () => {},
    /** Leva a cena até o mar escolhido; null traz de volta à vila. */
    private readonly travel: (region: string | null) => void = () => {},
  ) {}

  get state(): FishingState | null {
    return this.current;
  }

  onChange(listener: FishingListener): void {
    this.listener = listener;
  }

  cast(): void {
    const save = this.store.get();
    const level = levelFromXp(save.player.totalXp).level;
    const bait = activeBait(save);
    this.current = castLine(pickSpecies(level, this.random, luckNow(save, Date.now(), bait?.rareBoost)), this.random, level, {
      barBonus: upgradeBonus(save, 'rod') + (bait?.barBonus ?? 0) + tutorialBarBonus(save),
      gainBonus: upgradeBonus(save, 'reel'),
      biteFactor: bait?.biteFactor,
    });
    this.store.update(consumeBait);
    this.outcome = null;
    this.holding = this.pressed = false;
    const { id } = currentSea(save);
    if (isFarSea(id)) {
      if (this.away !== id) this.travel(id);
      this.away = id;
    } else {
      const { u, v, zoom } = CAMERA.fishingView;
      this.camera.focus(u, v, zoom);
    }
    this.publish();
  }

  setHolding(holding: boolean): void {
    if (holding && !this.holding) this.pressed = true;
    this.holding = holding;
  }

  stop(): void {
    if (!this.current) return;
    this.current = this.outcome = null;
    if (this.away) this.travel(null);
    else this.camera.reset();
    this.away = null;
    this.publish();
  }

  update(dt: number): void {
    const state = this.current;
    if (!state || state.phase === 'caught' || state.phase === 'escaped') return;
    this.current = stepFishing(state, dt, { pressed: this.pressed, holding: this.holding }, this.random);
    this.pressed = false;
    const caught = catchOf(this.current);
    if (caught) {
      const result = receiveCatch(this.store.get(), caught);
      this.outcome = { caught, xp: result.xp, isNew: result.isNew, isRecord: result.isRecord };
      this.store.update(() => result.save);
    }
    this.publish();
  }

  private publish(): void {
    const state = this.current;
    const active = state && state.phase !== 'caught' && state.phase !== 'escaped';
    this.bobber.setMode(active ? (state.phase as 'waiting' | 'bite' | 'reeling') : 'hidden', state?.progress);
    this.observe(state);
    this.listener(state, this.outcome);
  }
}
