import type { Store } from '../core/Store';
import type { SaveData } from '../../shared/save';
import { type Catch, type Random } from '../gameplay/catch';
import { castLine, catchOf, isAim, startAim, stepAim, stepFishing, type AnglingState } from '../gameplay/fishing';
import { currentSea } from '../gameplay/seas';
import { activeBait } from '../gameplay/shop';
import { levelFromXp } from '../gameplay/progression';
import { tutorialBarBonus } from '../gameplay/tutorial';
import { upgradeBonus } from '../gameplay/upgrades';
import { FISH, type RegionId } from '../data/fish';
import type { Dispatch } from './actions';
import type { FishingScene } from './FishingScene';

export interface FishingOutcome {
  caught: Catch;
  xp: number;
  isNew: boolean;
  /** Mais pesado que todos os anteriores da espécie. */
  isRecord: boolean;
}

export type FishingListener = (state: AnglingState | null, outcome: FishingOutcome | null) => void;

/** Liga a máquina de estados da pesca ao loop, à cena, ao save e à interface. */
export class FishingController {
  private current: AnglingState | null = null;
  private outcome: FishingOutcome | null = null;
  private holding = false;
  private pressed = false;
  private listener: FishingListener = () => {};
  /** Onde quem pesca está de pé; null é em casa, com a vara guardada. */
  private at: RegionId | null = null;

  constructor(
    private readonly store: Store<SaveData>,
    private readonly dispatch: Dispatch,
    private readonly scene: FishingScene,
    private readonly random: Random = Math.random,
    private readonly observe: (state: AnglingState | null) => void = () => {},
  ) {}

  get state(): AnglingState | null {
    return this.current;
  }

  onChange(listener: FishingListener): void {
    this.listener = listener;
  }

  /** Pega a vara no mar escolhido. A linha só sai quando a pessoa soltar o lance. */
  cast(): void {
    const { id } = currentSea(this.store.get());
    this.outcome = null;
    this.holding = this.pressed = false;
    if (this.at === id && this.current?.phase !== 'travel') this.current = startAim();
    else {
      this.at = id;
      this.current = startAim('travel');
      this.scene.enter(id, () => {
        if (this.current?.phase !== 'travel') return;
        // O toque que apressou a viagem não vale como lance.
        this.holding = this.pressed = false;
        this.current = startAim();
        this.publish();
      });
    }
    this.publish();
  }

  setHolding(holding: boolean): void {
    if (holding && this.current?.phase === 'travel') return this.scene.skip();
    if (holding && !this.holding) this.pressed = true;
    this.holding = holding;
  }

  stop(): void {
    if (!this.current) return;
    this.current = this.outcome = null;
    this.at = null;
    this.scene.leave();
    this.publish();
  }

  update(dt: number): void {
    const state = this.current;
    if (!state || state.phase === 'caught' || state.phase === 'escaped') return;
    const input = { pressed: this.pressed, holding: this.holding };
    this.pressed = false;
    if (isAim(state)) {
      const { state: next, thrown } = stepAim(state, dt, input);
      this.current = next;
      if (thrown) this.throwLine(next.power);
    } else {
      this.current = stepFishing(state, dt, input, this.random);
      const caught = catchOf(this.current);
      if (caught) {
        const { xp, isNew, isRecord } = this.dispatch('land', caught.quality);
        this.outcome = { caught, xp, isNew, isRecord };
      }
    }
    this.publish();
  }

  /** A isca é gasta e o peixe é sorteado no momento em que a linha sai. */
  private throwLine(power: number): void {
    const save = this.store.get();
    const bait = activeBait(save);
    const line = this.dispatch('cast').save.line!;
    this.current = castLine(
      FISH.find((f) => f.id === line.speciesId)!,
      line.weightKg,
      this.random,
      levelFromXp(save.player.totalXp).level,
      {
        barBonus: upgradeBonus(save, 'rod') + (bait?.barBonus ?? 0) + tutorialBarBonus(save),
        gainBonus: upgradeBonus(save, 'reel'),
        biteFactor: bait?.biteFactor,
      },
      power,
    );
  }

  private publish(): void {
    this.observe(this.current);
    this.listener(this.current, this.outcome);
  }
}
