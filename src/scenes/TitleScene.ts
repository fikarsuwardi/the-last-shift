import Phaser from 'phaser';
import { bridge } from '../bridge';
import { FADE_MS, SCENES, TITLE_STAGE } from '../config';
import { Rain } from '../art/rain';
import { coverZoom } from '../store/camera';
import { audio } from '../audio/sound';
import { advance, beginNew } from '../play';
import type { ChapterId } from '../systems/runState';
import { session } from '../systems/session';
import { showHud } from '../ui/hud';
import { closePanel } from '../ui/panels';
import { hideTitle, showTitle } from '../ui/title';
import { TITLE_ART_SCALE } from '../art/textures';
import { NIGHT_RGB, ROOM_SCENES } from './RoomScene';

/** The store from across the rainy street, under the HTML title menu. */
export class TitleScene extends Phaser.Scene {
  private rain!: Rain;
  private leaving = false;
  private offs: Array<() => void> = [];

  constructor() {
    super(SCENES.title);
  }

  create(): void {
    this.leaving = false;
    showHud(false);
    audio.setAmbience('title');
    this.add.image(TITLE_STAGE.width / 2, TITLE_STAGE.height / 2, 'title').setScale(1 / TITLE_ART_SCALE);
    this.rain = new Rain(this.add.graphics(), [{ x: 0, y: 0, w: TITLE_STAGE.width, h: TITLE_STAGE.height }], 160, 0.22);

    this.placeCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.placeCamera, this);
    this.offs.push(
      bridge.on('newGame', ({ chapter }) => this.leave(true, chapter)),
      bridge.on('continueGame', () => this.leave(false, 1)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.placeCamera, this);
      for (const off of this.offs) off();
      this.offs = [];
      hideTitle();
    });

    showTitle();
    this.cameras.main.fadeIn(FADE_MS, ...NIGHT_RGB);
  }

  update(_time: number, delta: number): void {
    this.rain.update(delta);
  }

  private placeCamera(): void {
    const cam = this.cameras.main;
    const zoom = coverZoom(this.scale.width, this.scale.height, TITLE_STAGE.width, TITLE_STAGE.height);
    cam.setZoom(zoom);
    // A view wider than the art loses some top and bottom: keep the sky, where the title sits
    // (otherwise the tagline lands on the store sign), and lose some road instead.
    const visibleH = this.scale.height / zoom;
    cam.centerOn(TITLE_STAGE.width / 2, Math.min(TITLE_STAGE.height / 2, visibleH / 2));
  }

  /** New Game, Chapter 2 or Continue: set up the run, fade out, open the store. */
  private leave(fresh: boolean, chapter: ChapterId): void {
    if (this.leaving) return;
    this.leaving = true;
    closePanel();
    if (fresh || !session.continueRun()) beginNew(chapter);
    else advance();
    const room = session.run?.room ?? 'store';
    hideTitle();
    this.cameras.main.fadeOut(FADE_MS, ...NIGHT_RGB);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(ROOM_SCENES[room]));
  }
}
