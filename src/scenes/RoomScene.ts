import Phaser from 'phaser';
import { bridge } from '../bridge';
import { ART_SCALE, COLORS, DEBUG, DRAG_THRESHOLD_PX, FADE_MS, KEY_PAN_SPEED, RENDER_SCALE, SCENES } from '../config';
import { audio } from '../audio/sound';
import { beginNew } from '../play';
import { attentionFor } from '../story/beats';
import { clampCenterX, fitStage, type StageFit } from '../store/camera';
import type { Hotspot, LocationId } from '../store/hotspots';
import { FLOOR_Y, WALL_TOP } from '../store/layout';
import { withRoom, type ChapterId, type RoomId } from '../systems/runState';
import { session } from '../systems/session';
import { isBusy } from '../ui/busy';
import { showHud } from '../ui/hud';
import { closePanel } from '../ui/panels';

export const NIGHT_RGB = [16, 27, 45] as const;
/** Extra touch area around every object, in world units. */
const HIT_PAD = 12;

export interface RoomSetup {
  sceneKey: string;
  room: RoomId;
  texture: string;
  stage: { width: number; height: number };
  hotspots: readonly Hotspot[];
  /** Flat colors that continue the painted room past its edges when the screen leaves room. */
  margin: { ceiling: number; wallLeft: number; wallRight: number; floor: number };
  /** A light that stutters now and then (off when the player asked for calm visuals). */
  flicker: boolean;
}

/** Scene key of each room. */
export const ROOM_SCENES: Record<RoomId, string> = {
  store: SCENES.store,
  backroom: SCENES.backroom,
};

/**
 * A room the player looks around in: painted art, objects to tap, drag / wheel / keys to pan when
 * it does not fit, hover highlight and name, a flash on tap, gentle rings on objects the current
 * objective points to, and doors to other rooms. The store and the back room extend it.
 */
export abstract class RoomScene extends Phaser.Scene {
  protected fit!: StageFit;
  protected centerX = 0;
  private highlightGfx!: Phaser.GameObjects.Graphics;
  protected pulseGfx!: Phaser.GameObjects.Graphics;
  private attentionGfx!: Phaser.GameObjects.Graphics;
  private attention: Hotspot[] = [];
  /** Objects that come and go (customers, items on the counter). */
  private extraSpots = new Map<string, { spot: Hotspot; zone: Phaser.GameObjects.Zone }>();
  private debugRects = new Map<Phaser.GameObjects.Zone, Phaser.GameObjects.Rectangle>();
  private dimmer!: Phaser.GameObjects.Rectangle;
  /** Darker edges of the view, fixed to the camera. */
  private vignette!: Phaser.GameObjects.Image;
  private flickerStart = -1;
  private nextFlicker = 0;
  private dragFrom: { x: number; center: number } | null = null;
  private dragging = false;
  protected focusTween: Phaser.Tweens.Tween | null = null;
  private wheelSave = 0;
  private keyLeft: Phaser.Input.Keyboard.Key[] = [];
  private keyRight: Phaser.Input.Keyboard.Key[] = [];
  private offs: Array<() => void> = [];
  private leaving = false;

  constructor(protected readonly setup: RoomSetup) {
    super(setup.sceneKey);
  }

  /** Room specific art and effects, drawn above the painted texture. */
  protected abstract createEffects(): void;
  protected abstract updateEffects(time: number, delta: number): void;
  /** Where the camera starts (world x). */
  protected abstract startCenterX(): number;
  /** Navigation bar Counter / Back Room. */
  protected abstract onFocus(location: LocationId): void;
  /** Called after the room is set up and faded in. */
  protected afterEnter(): void {}
  /** Called when the run changes (objective, clock). */
  protected onRunChange(): void {}
  /** Remember where the player looks (store only). */
  protected saveView(): void {}
  /** Called at the end of create, after the fixed objects exist (dynamic ones go on top). */
  protected afterSetup(): void {}

  create(): void {
    this.leaving = false;
    this.flickerStart = -1;
    this.extraSpots.clear();
    this.debugRects.clear();
    if (!session.run) session.startNew();
    session.update((run) => withRoom(run, this.setup.room));
    showHud(true);
    audio.setAmbience(this.setup.room);

    this.paintMargins();
    this.add.image(0, 0, this.setup.texture).setOrigin(0).setScale(1 / ART_SCALE);
    this.createEffects();
    this.attentionGfx = this.add.graphics().setDepth(38);
    this.pulseGfx = this.add.graphics().setDepth(39);
    this.highlightGfx = this.add.graphics().setDepth(40);
    this.vignette = this.add.image(0, 0, 'vignette').setScrollFactor(0).setDepth(45);
    this.dimmer = this.add.rectangle(0, 0, this.setup.stage.width, this.setup.stage.height, COLORS.night, 0).setOrigin(0).setDepth(50);
    this.createHotspots();
    this.createInput();

    this.offs.push(
      bridge.on('focus', ({ location }) => this.onFocus(location)),
      bridge.on('enterRoom', ({ room }) => this.goTo(room)),
      bridge.on('quitToTitle', () => this.quit()),
      bridge.on('newGame', ({ chapter }) => this.replay(chapter)),
      bridge.on('fx', ({ kind }) => {
        if (kind === 'flicker' && !session.calm) this.flickerStart = this.time.now;
      }),
      session.onChange(() => {
        this.refreshAttention();
        this.onRunChange();
      }),
    );

    this.afterSetup();
    this.refreshAttention();
    this.centerX = this.startCenterX();
    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      for (const off of this.offs) off();
      this.offs = [];
      bridge.emit('hover', null);
    });
    this.nextFlicker = this.time.now + 6000;
    this.cameras.main.fadeIn(FADE_MS, ...NIGHT_RGB);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => this.afterEnter());
  }

  update(time: number, delta: number): void {
    this.updateKeys(delta);
    this.updateEffects(time, delta);
    const calm = session.calm;
    this.attentionGfx.setAlpha(calm ? 0.85 : 0.45 + 0.4 * ((Math.sin(time / 320) + 1) / 2));
    if (!this.setup.flicker) return;
    if (!calm && time > this.nextFlicker && this.flickerStart < 0) this.flickerStart = time;
    if (this.flickerStart >= 0) {
      const t = time - this.flickerStart;
      const alpha = t < 70 ? 0.16 : t < 150 ? 0 : t < 200 ? 0.1 : 0;
      this.dimmer.setAlpha(calm ? 0 : alpha);
      if (t >= 200) {
        this.flickerStart = -1;
        this.nextFlicker = time + 9000 + Math.random() * 14000;
      }
    }
  }

  // Layout and camera.

  private paintMargins(): void {
    const m = 700;
    const { width: W, height: H } = this.setup.stage;
    const c = this.setup.margin;
    this.add.rectangle(-m, -m, W + m * 2, m + WALL_TOP, c.ceiling).setOrigin(0);
    this.add.rectangle(-m, H, W + m * 2, m, c.floor).setOrigin(0);
    this.add.rectangle(-m, WALL_TOP, m, FLOOR_Y - WALL_TOP, c.wallLeft).setOrigin(0);
    this.add.rectangle(W, WALL_TOP, m, FLOOR_Y - WALL_TOP, c.wallRight).setOrigin(0);
    this.add.rectangle(-m, FLOOR_Y, m, H - FLOOR_Y, c.floor).setOrigin(0);
    this.add.rectangle(W, FLOOR_Y, m, H - FLOOR_Y, c.floor).setOrigin(0);
  }

  private layout(): void {
    this.fit = fitStage(this.scale.width, this.scale.height, this.setup.stage.width, this.setup.stage.height);
    const cam = this.cameras.main;
    cam.setZoom(this.fit.zoom);
    // Fixed to the camera: zoom scales around the middle of the view, so size it back.
    this.vignette.setPosition(cam.width / 2, cam.height / 2).setDisplaySize(cam.width / cam.zoom + 4, cam.height / cam.zoom + 4);
    this.setCenter(this.centerX);
  }

  protected setCenter(x: number): void {
    this.centerX = clampCenterX(this.fit, x);
    this.cameras.main.centerOn(this.centerX, this.fit.centerY);
  }

  /** Slides the view to x (when it can pan). */
  protected slideTo(x: number, ms: number): void {
    this.focusTween?.stop();
    const target = clampCenterX(this.fit, x);
    if (!this.fit.pannable || Math.abs(target - this.centerX) <= 1) return;
    const from = this.centerX;
    this.focusTween = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ms,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => this.setCenter(from + (target - from) * (tween.getValue() ?? 1)),
    });
  }

  /** Briefly outlines these objects (feedback for a navigation button). */
  protected pulse(spots: readonly Hotspot[], delay: number): void {
    const g = this.pulseGfx;
    g.clear();
    for (const spot of spots) this.outline(g, spot, 0.9, 0.1);
    this.tweens.killTweensOf(g);
    g.setAlpha(1);
    this.tweens.add({ targets: g, alpha: 0, delay, duration: 700 });
  }

  // Objects.

  private createHotspots(): void {
    for (const spot of this.setup.hotspots) this.makeZone(spot);
  }

  /** Adds an object that comes and goes (a customer, an item on the counter). */
  protected addSpot(spot: Hotspot): void {
    if (this.extraSpots.has(spot.id)) return;
    this.extraSpots.set(spot.id, { spot, zone: this.makeZone(spot) });
    this.refreshAttention();
  }

  protected removeSpot(id: string): void {
    const entry = this.extraSpots.get(id);
    if (!entry) return;
    this.debugRects.get(entry.zone)?.destroy();
    this.debugRects.delete(entry.zone);
    entry.zone.destroy();
    this.extraSpots.delete(id);
    this.highlightGfx.clear();
    bridge.emit('hover', null);
    this.refreshAttention();
  }

  private makeZone(spot: Hotspot): Phaser.GameObjects.Zone {
    {
      const { x, y, w, h } = spot.rect;
      // The touch area reaches a little past the art, so small objects stay easy to tap.
      const zone = this.add.zone(x + w / 2, y + h / 2, w + HIT_PAD * 2, h + HIT_PAD * 2).setInteractive({ useHandCursor: true });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, (pointer: Phaser.Input.Pointer) => this.hover(spot, pointer));
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_MOVE, (pointer: Phaser.Input.Pointer) => this.hover(spot, pointer));
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => this.unhover());
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        if (isBusy()) return;
        // Tap feedback: a quick brighter flash on the object.
        this.highlightGfx.clear();
        this.outline(this.highlightGfx, spot, 1, 0.28);
      });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer: Phaser.Input.Pointer) => {
        if (this.dragging || pointer.getDistance() > DRAG_THRESHOLD_PX * RENDER_SCALE || isBusy()) return;
        this.unhover();
        bridge.emit('inspect', { id: spot.id });
      });
      if (DEBUG) this.debugRects.set(zone, this.add.rectangle(x, y, w, h).setOrigin(0).setStrokeStyle(2, COLORS.danger, 0.9).setDepth(60));
      return zone;
    }
  }

  private hover(spot: Hotspot, pointer: Phaser.Input.Pointer): void {
    if (this.dragging || isBusy()) return;
    if (!pointer.isDown) {
      this.highlightGfx.clear();
      this.outline(this.highlightGfx, spot, 0.95, 0.12);
    }
    // Touch has no hover: the tap inspects straight away, so no label.
    if (pointer.wasTouch) return;
    const event = pointer.event as MouseEvent | undefined;
    if (!event || typeof event.clientX !== 'number') return;
    bridge.emit('hover', { name: spot.name, seen: session.run?.seen.includes(spot.id) ?? false, x: event.clientX, y: event.clientY });
  }

  private unhover(): void {
    this.highlightGfx.clear();
    bridge.emit('hover', null);
  }

  protected outline(g: Phaser.GameObjects.Graphics, spot: Hotspot, alpha: number, fill: number): void {
    const pad = 6;
    const { x, y, w, h } = spot.rect;
    g.fillStyle(COLORS.paper, fill);
    g.fillRoundedRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 10);
    g.lineStyle(3, COLORS.paper, alpha);
    g.strokeRoundedRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 10);
  }

  /** A soft ring around objects the objective points to, so nobody is ever stuck. */
  private refreshAttention(): void {
    const run = session.run;
    const ids = run ? attentionFor(run) : [];
    const all = [...this.setup.hotspots, ...[...this.extraSpots.values()].map((e) => e.spot)];
    this.attention = all.filter((h) => ids.includes(h.id));
    const g = this.attentionGfx;
    g.clear();
    for (const spot of this.attention) {
      const pad = 12;
      const { x, y, w, h } = spot.rect;
      g.lineStyle(4, COLORS.interior, 1);
      g.strokeRoundedRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 14);
    }
  }

  // Input: drag, wheel and keys to look around.

  private createInput(): void {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      this.dragFrom = { x: pointer.x, center: this.centerX };
      this.dragging = false;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || !this.dragFrom || !this.fit.pannable || isBusy()) return;
      const dx = pointer.x - this.dragFrom.x;
      if (!this.dragging) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX * RENDER_SCALE) return;
        this.dragging = true;
        this.focusTween?.stop();
        this.unhover();
      }
      this.setCenter(this.dragFrom.center - dx / this.fit.zoom);
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      if (this.dragging) this.saveView();
      else this.highlightGfx.clear();
      this.dragFrom = null;
      // Objects get their own pointerup first, so they still see the drag.
      this.dragging = false;
    });
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (_p: Phaser.Input.Pointer, _o: unknown, dx: number, dy: number) => {
      if (!this.fit.pannable || isBusy()) return;
      this.focusTween?.stop();
      this.setCenter(this.centerX + ((Math.abs(dx) > Math.abs(dy) ? dx : dy) * RENDER_SCALE) / this.fit.zoom);
      window.clearTimeout(this.wheelSave);
      this.wheelSave = window.setTimeout(() => this.saveView(), 300);
    });
    const kb = this.input.keyboard;
    if (kb) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keyLeft = [kb.addKey(K.LEFT, false), kb.addKey(K.A, false)];
      this.keyRight = [kb.addKey(K.RIGHT, false), kb.addKey(K.D, false)];
    }
  }

  private updateKeys(delta: number): void {
    if (!this.fit?.pannable || isBusy()) return;
    const dir = (this.keyRight.some((k) => k.isDown) ? 1 : 0) - (this.keyLeft.some((k) => k.isDown) ? 1 : 0);
    if (dir === 0) {
      if (this.keyLeft.some((k) => Phaser.Input.Keyboard.JustUp(k)) || this.keyRight.some((k) => Phaser.Input.Keyboard.JustUp(k))) this.saveView();
      return;
    }
    this.focusTween?.stop();
    this.setCenter(this.centerX + dir * KEY_PAN_SPEED * (Math.min(delta, 50) / 1000));
  }

  // Leaving.

  /** Through a door: fade out and start the other room, passing where to look. */
  protected goTo(room: RoomId, focus?: LocationId): void {
    if (this.leaving || room === this.setup.room) return;
    this.leaving = true;
    closePanel();
    this.cameras.main.fadeOut(FADE_MS, ...NIGHT_RGB);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(ROOM_SCENES[room], { focus }));
  }

  /** Replay (or Chapter 2) from the ending screen: a new shift starts at the counter. */
  private replay(chapter: ChapterId): void {
    if (this.leaving) return;
    this.leaving = true;
    closePanel();
    this.cameras.main.fadeOut(FADE_MS, ...NIGHT_RGB);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      beginNew(chapter);
      this.scene.start(ROOM_SCENES.store);
    });
  }

  private quit(): void {
    if (this.leaving) return;
    this.leaving = true;
    closePanel();
    this.cameras.main.fadeOut(FADE_MS, ...NIGHT_RGB);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      session.leave();
      this.scene.start(SCENES.title);
    });
  }
}
