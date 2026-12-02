import { SCENES } from '../config';
import { BACKROOM_HOTSPOTS, BACKROOM_STAGE, BR } from '../store/backroom';
import type { LocationId } from '../store/hotspots';
import type { RoomId } from '../systems/runState';
import { enteredBackRoom } from '../ui/inspect';
import { RoomScene } from './RoomScene';

/** Behind the STAFF ONLY door: lockers, the shift log, key hooks, a stopped clock, a desk. */
export class BackRoomScene extends RoomScene {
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

  /** Start just inside the door. */
  protected startCenterX(): number {
    return BR.exitDoor.x + 320;
  }

  protected createEffects(): void {}

  protected updateEffects(): void {}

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
