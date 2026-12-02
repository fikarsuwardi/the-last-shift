import Phaser from 'phaser';
import { ART_SCALE, COLORS, FOCUS_MS, SCENES, STAGE, WALK_SPEED } from '../config';
import { ITEM_BOX, MORE_ITEM_BOX, SLIP_BOX } from '../art/peopleArt';
import { Rain } from '../art/rain';
import { advance } from '../play';
import { ITEMS } from '../story/items';
import { atDoor, canContinue, continueNight, finaleState, quietDelayS } from '../story/finale';
import { NOTES } from '../story/notes';
import { SEATS } from '../story/visitData';
import { RECEIPTS } from '../story/receipts';
import {
  VISITS,
  arrived,
  currentVisit,
  itemsOnCounter,
  latestReceipt,
  left,
  notesOnCounter,
  phaseOf,
  seatOf,
  seated,
  talkOf,
  type Visit,
} from '../story/visits';
import { HOTSPOTS, LOCATIONS, nearestLocation, type LocationId } from '../store/hotspots';
import { DETAIL, LAYOUT, type Rect } from '../store/layout';
import { SHIFT_START } from '../systems/clock';
import { withLocation } from '../systems/runState';
import { session } from '../systems/session';
import { isBusy } from '../ui/busy';
import { cue } from '../ui/feedback';
import { promptPhone } from '../ui/inspect';
import { RoomScene } from './RoomScene';

const STATIC_W = 32;
const STATIC_H = 21;

/** Where customers walk: in through the door, to the left end of the counter. */
const DOOR_X = LAYOUT.door.x + LAYOUT.door.w / 2;
const COUNTER_X = 1222;
const FEET_Y = 700;
const PERSON_W = 120;
const PERSON_H = 330;

/** Items go on the counter left to right, in the order the customer puts them down. */
const ITEM_SLOTS = [1306, 1364, 1420, 1476];
const ITEM_BOTTOM = 562;
const ITEM_SIZES: Record<string, { w: number; h: number }> = { ...ITEM_BOX, ...MORE_ITEM_BOX };

/** Something a customer left on the counter, near where they stood. */
const NOTE_SPOT = { x: 1306, bottom: 568 };

/** Ray's van, parked across the street behind the window. */
const VAN_SPOT = { x: 58, y: 424 };

/** The receipt coming out of the printer. */
const PAPER = { x: LAYOUT.printer.x + 18, bottom: LAYOUT.printer.y + 2, w: 38, h: 96 };

const AT_COUNTER = ['greet', 'decide', 'fetch', 'scan', 'pay', 'talk'];

/** Every customer who can come in (one texture each). */
const CUSTOMERS = [...new Set(Object.values(VISITS).map((v) => v.customer))];

type Walk = 'none' | 'in' | 'counter' | 'out' | 'seat';

/**
 * The store: the hub of the game. Ambient effects on top of the painted interior: rain on the
 * glass, the blinking traffic light across the street, CCTV static on the storage camera, and
 * the wall clock showing the in-game time. Customers come and go as the night goes on.
 */
export class StoreScene extends RoomScene {
  private focusOnEnter: LocationId | null = null;
  private handsGfx!: Phaser.GameObjects.Graphics;
  private rain!: Rain;
  private amber!: Phaser.GameObjects.Arc;
  private staticTex: Phaser.Textures.CanvasTexture | null = null;
  private staticImage!: Phaser.GameObjects.Image;
  private staticAt = 0;
  private van!: Phaser.GameObjects.Image;
  private vanShown = false;
  private customer: Phaser.GameObjects.Image | null = null;
  private customerSpotId: string | null = null;
  private walk: Walk = 'none';
  private seats = new Map<string, Phaser.GameObjects.Image>();
  /** Customers who stayed and are walking somewhere (to the door, out of it). */
  private seatWalks = new Set<string>();
  private items = new Map<string, Phaser.GameObjects.Image>();
  private notes = new Map<string, Phaser.GameObjects.Image>();
  private paperGfx!: Phaser.GameObjects.Graphics;
  private paperId: string | null = null;
  private doorFlash!: Phaser.GameObjects.Rectangle;
  private idleMs = 0;
  private syncing = false;
  private finaleFocused = false;
  private hallFocused = false;

  constructor() {
    super({
      sceneKey: SCENES.store,
      room: 'store',
      texture: 'store',
      stage: STAGE,
      hotspots: HOTSPOTS,
      // The colors at the edges of the painted room (the floor: its front edge).
      margin: { ceiling: 0x979385, wallLeft: 0xbcb396, wallRight: 0x584e3b, floor: 0x524c41 },
      flicker: true,
    });
  }

  /** `focus`: where to look when coming in from another room. */
  init(data: { focus?: LocationId } | undefined): void {
    this.focusOnEnter = data?.focus ?? null;
  }

  protected startCenterX(): number {
    // From 3:50 the night happens at the front door.
    const finale = session.run ? finaleState(session.run) : null;
    if (!this.focusOnEnter && (finale === 'stand' || finale === 'door' || finale === 'playing')) return LOCATIONS.entrance.focusX;
    const focus = this.focusOnEnter;
    if (focus) session.update((run) => withLocation(run, focus));
    return LOCATIONS[focus ?? session.run?.location ?? 'counter'].focusX;
  }

  protected createEffects(): void {
    // The van goes behind the rain on the glass.
    this.van = this.add.image(VAN_SPOT.x, VAN_SPOT.y, 'van').setOrigin(0).setScale(1 / ART_SCALE).setAlpha(0);
    this.rain = new Rain(this.add.graphics(), [DETAIL.windowGlass, DETAIL.doorGlass], 70);
    this.amber = this.add.circle(DETAIL.trafficAmber.x, DETAIL.trafficAmber.y, 6, 0xf5b941);
    this.handsGfx = this.add.graphics();
    const feed = DETAIL.cctvFeeds[3];
    this.staticTex = this.textures.exists('cctv-static')
      ? (this.textures.get('cctv-static') as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas('cctv-static', STATIC_W, STATIC_H);
    this.staticImage = this.add.image(feed.x, feed.y, 'cctv-static').setOrigin(0).setDisplaySize(feed.w, feed.h);
    const glass = DETAIL.doorGlass;
    this.doorFlash = this.add.rectangle(glass.x, glass.y, glass.w, glass.h, COLORS.interior, 0).setOrigin(0);
    this.paperGfx = this.add.graphics().setDepth(20);
    this.drawHands();
    this.vanShown = false;
    this.customer = null;
    this.customerSpotId = null;
    this.walk = 'none';
    this.seats = new Map();
    this.seatWalks = new Set();
    this.items = new Map();
    this.notes = new Map();
    this.paperId = null;
    this.idleMs = 0;
    this.finaleFocused = false;
    this.hallFocused = false;
  }

  protected afterSetup(): void {
    this.syncVisit(true);
  }

  protected updateEffects(time: number, delta: number): void {
    this.rain.update(delta);
    const calm = session.calm;
    // Traffic light: slow blink, steady when calm.
    this.amber.setAlpha(calm ? 0.75 : Math.floor(time / 1000) % 2 === 0 ? 1 : 0.15);
    // CCTV static on the storage camera.
    if (time - this.staticAt > (calm ? 450 : 110)) {
      this.staticAt = time;
      this.drawStatic(calm);
    }
    // A small step bounce while a customer walks.
    const bounce = FEET_Y - Math.abs(Math.sin(time / 130)) * 6;
    if (this.customer && (this.walk === 'in' || this.walk === 'out' || this.walk === 'seat')) this.customer.y = bounce;
    for (const customer of this.seatWalks) {
      const image = this.seats.get(customer);
      if (image) image.y = bounce;
    }
    // The next customer or event (or, after the last receipt, Daniel standing up) comes anyway if
    // the player keeps exploring. Time only counts while the store is on screen and no panel is
    // open, and is never shown.
    const run = session.run;
    if (run && canContinue(run)) {
      if (!isBusy()) this.idleMs += delta;
      if (this.idleMs > quietDelayS(run) * 1000) {
        this.idleMs = 0;
        advance(continueNight);
      }
    } else this.idleMs = 0;
  }

  protected onRunChange(): void {
    this.drawHands();
    this.syncVisit(false);
  }

  // Customers.

  /**
   * Makes the store match the run: the customer walking in, waiting, walking out or walking to
   * where they stay, customers who stayed, the van, items and notes on the counter, the receipt
   * in the printer. `instant` (entering the store, or Continue) finishes any walk at once.
   */
  private syncVisit(instant: boolean): void {
    if (this.syncing) return;
    this.syncing = true;
    try {
      const run = session.run;
      if (!run) return;
      const visit = currentVisit(run);
      const phase = phaseOf(run);
      if (visit && phase === 'arriving') {
        if (instant) {
          this.placeCustomer(visit, COUNTER_X);
          this.walk = 'counter';
          this.addCustomerSpot(visit);
          advance(arrived);
        } else if (this.walk === 'none') this.walkIn(visit);
      } else if (visit && phase && AT_COUNTER.includes(phase)) {
        if (!this.customer) {
          this.placeCustomer(visit, COUNTER_X);
          this.walk = 'counter';
        }
        if (this.walk === 'counter') this.addCustomerSpot(visit);
      } else if (visit && phase === 'leaving') {
        if (instant || !this.customer) {
          this.removeCustomer();
          advance(left);
        } else if (this.walk !== 'out') this.walkOut();
      } else if (visit && phase === 'seating') {
        if (instant || !this.customer) {
          this.removeCustomer();
          advance(seated);
        } else if (this.walk !== 'seat') this.walkToSeat(talkOf(run, visit).stay?.x ?? COUNTER_X);
      } else if (this.walk !== 'out' && this.walk !== 'seat') this.removeCustomer();
      this.syncSeated(instant);
      this.syncFinale();
      this.syncVan(instant);
      this.syncItems(instant);
      this.syncNotes(instant);
      this.syncPaper(instant);
    } finally {
      this.syncing = false;
    }
  }

  private personAt(customer: string, x: number, depth: number): Phaser.GameObjects.Image {
    return this.add.image(x, FEET_Y, `person-${customer}`).setOrigin(0.5, 1).setScale(1 / ART_SCALE).setDepth(depth);
  }

  private placeCustomer(visit: Visit, x: number): void {
    this.customer?.destroy();
    this.customer = this.personAt(visit.customer, x, 30);
  }

  private personRect(x: number): Rect {
    return { x: x - PERSON_W / 2, y: FEET_Y - PERSON_H, w: PERSON_W, h: PERSON_H };
  }

  private addCustomerSpot(visit: Visit): void {
    const id = `customer:${visit.customer}`;
    this.customerSpotId = id;
    this.addSpot({ id, name: visit.name, location: 'counter', rect: this.personRect(COUNTER_X) });
  }

  private dropCustomerSpot(): void {
    if (this.customerSpotId) this.removeSpot(this.customerSpotId);
    this.customerSpotId = null;
  }

  private removeCustomer(): void {
    this.dropCustomerSpot();
    if (this.customer) this.tweens.killTweensOf(this.customer);
    this.customer?.destroy();
    this.customer = null;
    this.walk = 'none';
  }

  private chime(): void {
    cue('chime', 'cap.chime');
    this.tweens.killTweensOf(this.doorFlash);
    this.doorFlash.setAlpha(0);
    this.tweens.add({ targets: this.doorFlash, alpha: session.calm ? 0.15 : 0.35, duration: 160, yoyo: true });
  }

  private walkIn(visit: Visit): void {
    this.placeCustomer(visit, DOOR_X);
    const c = this.customer!;
    c.setAlpha(0).setFlipX(false);
    this.walk = 'in';
    this.chime();
    this.slideTo(LOCATIONS.counter.focusX, FOCUS_MS * 2);
    this.tweens.add({ targets: c, alpha: 1, duration: 220 });
    this.tweens.add({
      targets: c,
      x: COUNTER_X,
      duration: ((COUNTER_X - DOOR_X) / WALK_SPEED) * 1000,
      ease: 'Sine.easeOut',
      onComplete: () => {
        c.y = FEET_Y;
        this.walk = 'counter';
        this.addCustomerSpot(visit);
        advance(arrived);
      },
    });
  }

  private walkOut(): void {
    const c = this.customer;
    if (!c) return;
    this.dropCustomerSpot();
    this.walk = 'out';
    c.setFlipX(true);
    this.tweens.add({
      targets: c,
      x: DOOR_X,
      duration: (Math.abs(c.x - DOOR_X) / WALK_SPEED) * 1000,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.chime();
        this.tweens.add({
          targets: c,
          alpha: 0,
          duration: 260,
          onComplete: () => {
            c.destroy();
            if (this.customer === c) this.customer = null;
            this.walk = 'none';
            advance(left);
          },
        });
      },
    });
  }

  /** They stay: a walk to where they will wait (the window, the fridge). */
  private walkToSeat(x: number): void {
    const c = this.customer;
    if (!c) return;
    this.dropCustomerSpot();
    this.walk = 'seat';
    c.setFlipX(x < c.x);
    this.tweens.add({
      targets: c,
      x,
      duration: (Math.abs(c.x - x) / WALK_SPEED) * 1000,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        c.destroy();
        if (this.customer === c) this.customer = null;
        this.walk = 'none';
        advance(seated);
      },
    });
  }

  /**
   * Customers who stayed in the store, where they stopped. When their spot changes they walk
   * there; when they are gone they walk out of the door.
   */
  private syncSeated(instant: boolean): void {
    const run = session.run;
    if (!run) return;
    const visit = currentVisit(run);
    const active = visit && phaseOf(run) ? visit.customer : null;
    for (const customer of CUSTOMERS) {
      const x = seatOf(run, customer);
      const want = x !== null && customer !== active;
      const image = this.seats.get(customer);
      if (want && !image) {
        const seat = this.personAt(customer, x, 29);
        this.seats.set(customer, seat);
        this.faceRoom(seat);
        this.addSeatSpot(customer, x);
      } else if (want && image && image.x !== x && !this.seatWalks.has(customer)) {
        this.removeSpot(`customer:${customer}`);
        if (instant) {
          image.x = x;
          this.faceRoom(image);
          this.addSeatSpot(customer, x);
        } else this.walkSeat(customer, image, x);
      } else if (!want && image) {
        this.seats.delete(customer);
        if (customer !== active) this.removeSpot(`customer:${customer}`);
        if (instant || customer === active) {
          this.tweens.killTweensOf(image);
          this.seatWalks.delete(customer);
          image.destroy();
        } else this.walkSeatOut(customer, image);
      }
    }
  }

  /** At the window they look out at the street; anywhere else they face the room. */
  private faceRoom(image: Phaser.GameObjects.Image): void {
    image.setFlipX(image.x < DOOR_X);
  }

  private addSeatSpot(customer: string, x: number): void {
    const visits = Object.values(VISITS).filter((v) => v.customer === customer);
    const name = visits[visits.length - 1]?.name;
    if (!name) return;
    this.addSpot({ id: `customer:${customer}`, name, location: nearestLocation(x), rect: this.personRect(x) });
  }

  private walkSeat(customer: string, image: Phaser.GameObjects.Image, x: number): void {
    this.seatWalks.add(customer);
    image.setFlipX(x < image.x);
    this.tweens.add({
      targets: image,
      x,
      duration: (Math.abs(image.x - x) / WALK_SPEED) * 1000,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.seatWalks.delete(customer);
        image.y = FEET_Y;
        if (this.seats.get(customer) !== image) return;
        this.addSeatSpot(customer, x);
        // Re-check: the spot may have changed again, or the finale waits for this walk.
        this.syncVisit(false);
      },
    });
  }

  private walkSeatOut(customer: string, image: Phaser.GameObjects.Image): void {
    this.tweens.killTweensOf(image);
    this.seatWalks.add(customer);
    image.setFlipX(DOOR_X < image.x);
    this.tweens.add({
      targets: image,
      x: DOOR_X,
      duration: (Math.abs(image.x - DOOR_X) / WALK_SPEED) * 1000,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.chime();
        this.tweens.add({
          targets: image,
          alpha: 0,
          duration: 260,
          onComplete: () => {
            this.seatWalks.delete(customer);
            image.destroy();
          },
        });
      },
    });
  }

  /**
   * 3:50: the view turns to the door; once he has reached it, the final choice can come. In the
   * secret ending he follows you to the staff door, and the view goes with him.
   */
  private syncFinale(): void {
    const run = session.run;
    if (!run) return;
    if (finaleState(run) === 'playing' && seatOf(run, 'daniel') === SEATS.hall && !this.hallFocused) {
      this.hallFocused = true;
      const daniel = this.seats.get('daniel');
      const ms = daniel ? (Math.abs(daniel.x - SEATS.hall) / WALK_SPEED) * 1000 : FOCUS_MS * 2;
      this.slideTo(LOCATIONS.backroom.focusX, Math.max(ms, FOCUS_MS * 2));
    }
    if (finaleState(run) !== 'stand') return;
    if (!this.finaleFocused) {
      this.finaleFocused = true;
      session.update((r) => withLocation(r, 'entrance'));
      this.slideTo(LOCATIONS.entrance.focusX, FOCUS_MS * 2);
    }
    const daniel = this.seats.get('daniel');
    const x = seatOf(run, 'daniel');
    if (daniel && !this.seatWalks.has('daniel') && daniel.x === x) advance(atDoor);
  }

  /** Ray's van waits across the street while he is here. */
  private syncVan(instant: boolean): void {
    const run = session.run;
    if (!run) return;
    const visit = currentVisit(run);
    const finale = finaleState(run);
    // After his rest Ray goes back out to the van; it is gone by 3:58.
    const back = run.choices['ray-2'] === 'rest' && (finale === 'stand' || finale === 'door');
    const want = (visit?.customer === 'ray' && phaseOf(run) !== null && phaseOf(run) !== 'read') || seatOf(run, 'ray') !== null || back;
    if (want === this.vanShown) return;
    this.vanShown = want;
    const alpha = want ? 0.92 : 0;
    this.tweens.killTweensOf(this.van);
    if (instant) this.van.setAlpha(alpha);
    else this.tweens.add({ targets: this.van, alpha, duration: 900 });
  }

  /** Items waiting on the counter; a scanned one lifts off and fades (into the bag). */
  private syncItems(instant: boolean): void {
    const run = session.run;
    if (!run) return;
    const visit = currentVisit(run);
    const want = itemsOnCounter(run);
    const scanning = phaseOf(run) === 'scan';
    for (const id of want) {
      const item = ITEMS[id];
      const size = item ? ITEM_SIZES[item.art] : undefined;
      if (!item || !size || !visit) continue;
      const x = ITEM_SLOTS[Math.max(0, visit.items.indexOf(id)) % ITEM_SLOTS.length];
      if (!this.items.has(id)) {
        // Bottom-left origin: art taller than its box (the coffee's steam) rises above it.
        const image = this.add.image(x, ITEM_BOTTOM, `item-${item.art}`).setOrigin(0, 1).setScale(1 / ART_SCALE).setDepth(25);
        if (!instant) {
          image.setAlpha(0);
          this.tweens.add({ targets: image, alpha: 1, duration: 300 });
        }
        this.items.set(id, image);
      }
      if (scanning) this.addSpot({ id: `item:${id}`, name: item.name, location: 'counter', rect: { x, y: ITEM_BOTTOM - size.h, w: size.w, h: size.h } });
    }
    for (const [id, image] of [...this.items]) {
      if (want.includes(id)) continue;
      this.items.delete(id);
      this.removeSpot(`item:${id}`);
      if (instant) image.destroy();
      else this.tweens.add({ targets: image, y: image.y - 34, alpha: 0, duration: 280, onComplete: () => image.destroy() });
    }
  }

  /** Notes left on the counter until the player picks them up. */
  private syncNotes(instant: boolean): void {
    const run = session.run;
    if (!run) return;
    const want = notesOnCounter(run).filter((id) => NOTES[id]);
    for (const id of want) {
      if (this.notes.has(id)) continue;
      const image = this.add.image(NOTE_SPOT.x, NOTE_SPOT.bottom, 'note-slip').setOrigin(0, 1).setScale(1 / ART_SCALE).setDepth(26);
      if (!instant) {
        image.setAlpha(0);
        this.tweens.add({ targets: image, alpha: 1, duration: 300 });
      }
      this.notes.set(id, image);
      const rect = { x: NOTE_SPOT.x, y: NOTE_SPOT.bottom - SLIP_BOX.h, w: SLIP_BOX.w, h: SLIP_BOX.h };
      this.addSpot({ id: `note:${id}`, name: NOTES[id].name, location: 'counter', rect });
    }
    for (const [id, image] of [...this.notes]) {
      if (want.includes(id)) continue;
      this.notes.delete(id);
      this.removeSpot(`note:${id}`);
      image.destroy();
    }
  }

  /** The newest receipt sticks out of the printer; a new one prints out slowly. */
  private syncPaper(instant: boolean): void {
    const run = session.run;
    if (!run) return;
    const want = latestReceipt(run);
    if (want === this.paperId) return;
    this.paperId = want;
    this.tweens.killTweensOf(this.paperGfx);
    if (!want) {
      this.paperGfx.clear();
      return;
    }
    const marked = !!RECEIPTS[want]?.note || !!RECEIPTS[want]?.blank;
    if (instant) {
      this.drawPaper(1, marked);
      return;
    }
    cue('printer', 'cap.printer');
    this.tweens.addCounter({ from: 0, to: 1, duration: 1600, onUpdate: (t) => this.drawPaper(t.getValue() ?? 1, marked) });
  }

  private drawPaper(k: number, marked: boolean): void {
    const g = this.paperGfx;
    const h = PAPER.h * k;
    g.clear();
    g.fillStyle(COLORS.paper, 1);
    g.fillRect(PAPER.x, PAPER.bottom - h, PAPER.w, h);
    g.lineStyle(1, 0xb9b3a5, 1);
    for (let y = PAPER.bottom - 12; y > PAPER.bottom - h + 6; y -= 10) g.lineBetween(PAPER.x + 5, y, PAPER.x + PAPER.w - 8, y);
    // A line in red near the top once the whole receipt is out, when there is something odd on it.
    if (k >= 1 && marked) {
      g.lineStyle(2, COLORS.danger, 1);
      g.lineBetween(PAPER.x + 5, PAPER.bottom - h + 14, PAPER.x + PAPER.w - 6, PAPER.bottom - h + 14);
    }
  }

  protected onFocus(location: LocationId): void {
    if (location === 'backroom') {
      this.goTo('backroom');
      return;
    }
    session.update((run) => withLocation(run, location));
    this.slideTo(LOCATIONS[location].focusX, FOCUS_MS);
    this.pulse(HOTSPOTS.filter((h) => h.location === location), FOCUS_MS);
  }

  protected saveView(): void {
    if (!this.fit.pannable) return;
    const place = nearestLocation(this.centerX);
    session.update((run) => withLocation(run, place));
  }

  protected afterEnter(): void {
    void promptPhone();
  }

  private drawHands(): void {
    const clock = session.run?.clock ?? 0;
    const { x, y, r } = DETAIL.clockCenter;
    const minutes = SHIFT_START + clock;
    const hourAngle = ((minutes % 720) / 720) * Math.PI * 2;
    const minuteAngle = ((minutes % 60) / 60) * Math.PI * 2;
    const g = this.handsGfx;
    g.clear();
    g.lineStyle(5, COLORS.text, 1);
    g.lineBetween(x, y, x + Math.sin(hourAngle) * r * 0.5, y - Math.cos(hourAngle) * r * 0.5);
    g.lineStyle(3, COLORS.text, 1);
    g.lineBetween(x, y, x + Math.sin(minuteAngle) * r * 0.8, y - Math.cos(minuteAngle) * r * 0.8);
    g.fillStyle(COLORS.danger, 1);
    g.fillCircle(x, y, 3.5);
  }

  private drawStatic(calm: boolean): void {
    const tex = this.staticTex;
    if (!tex) return;
    const ctx = tex.getContext();
    const img = ctx.createImageData(STATIC_W, STATIC_H);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 60 + Math.random() * (calm ? 70 : 150);
      img.data[i] = v * 0.85;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    this.staticImage.setAlpha(calm ? 0.55 : 0.85);
  }
}
