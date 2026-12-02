import Phaser from 'phaser';
import { ART_SCALE, SCENES } from '../config';
import { endingOf, finaleState } from '../story/finale';
import { seatOf } from '../story/visits';
import { BACKROOM_HOTSPOTS, BACKROOM_STAGE, BR } from '../store/backroom';
import type { LocationId } from '../store/hotspots';
import type { RoomId } from '../systems/runState';
import { session } from '../systems/session';
import { enteredBackRoom } from '../ui/inspect';
import { RoomScene } from './RoomScene';

/** Where he waits in the secret ending while you clear the back door (feet, world units). */
const DANIEL_X = 1000;
const FEET_Y = 700;

/** Behind the STAFF ONLY door: lockers, the shift log, key hooks, a stopped clock, a desk. */
export class BackRoomScene extends RoomScene {
  private daniel: Phaser.GameObjects.Image | null = null;

  constructor() {
    super({
      sceneKey: SCENES.backroom,
      room: 'backroom',
      texture: 'backroom',
      stage: BACKROOM_STAGE,
      hotspots: BACKROOM_HOTSPOTS,
      // The colors at the edges of the painted room (the floor: its front edge).
      margin: { ceiling: 0x6b6b5b, wallLeft: 0x6c6c5e, wallRight: 0x656558, floor: 0x434341 },
      flicker: true,
    });
  }

  /** Start just inside the door (in the secret ending, at the back door). */
  protected startCenterX(): number {
    const run = session.run;
    if (run && endingOf(run) === 'secret' && finaleState(run) === 'playing') return BR.backDoor.x;
    return BR.exitDoor.x + 320;
  }

  protected createEffects(): void {
    this.daniel = null;
    this.syncDaniel(true);
  }

  protected updateEffects(): void {}

  protected onRunChange(): void {
    this.syncDaniel(false);
  }

  /** The secret ending: he waits by the back door, then goes out through it. */
  private syncDaniel(instant: boolean): void {
    const run = session.run;
    const want = !!run && endingOf(run) === 'secret' && finaleState(run) === 'playing' && seatOf(run, 'daniel') !== null;
    if (want && !this.daniel) {
      this.daniel = this.add.image(DANIEL_X, FEET_Y, 'person-daniel').setOrigin(0.5, 1).setScale(1 / ART_SCALE).setDepth(30);
      if (!instant) {
        this.daniel.setAlpha(0);
        this.tweens.add({ targets: this.daniel, alpha: 1, duration: 300 });
      }
    } else if (!want && this.daniel) {
      const daniel = this.daniel;
      this.daniel = null;
      if (instant) daniel.destroy();
      else this.tweens.add({ targets: daniel, x: BR.backDoor.x + BR.backDoor.w / 2, alpha: 0, duration: 900, ease: 'Sine.easeIn', onComplete: () => daniel.destroy() });
    }
  }

  protected onFocus(location: LocationId): void {
    if (location === 'counter') this.goTo('store', 'counter');
    else this.pulse(BACKROOM_HOTSPOTS, 0);
  }

  /** Leaving through the door puts you in the back hallway of the store. */
  protected goTo(room: RoomId, focus: LocationId = 'backroom'): void {
    super.goTo(room, focus);
  }

  protected afterEnter(): void {
    void enteredBackRoom();
  }
}
