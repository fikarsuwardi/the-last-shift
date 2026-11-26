import Phaser from 'phaser';
import { ART_SCALE, SCENES, STAGE, TITLE_STAGE } from '../config';
import { paintBackroom } from '../art/backroomArt';
import {
  ITEM_BOX,
  MORE_ITEM_BOX,
  PERSON_BOX,
  SLIP_BOX,
  VAN_BOX,
  paintBandages,
  paintCatfood,
  paintCoffee,
  paintDaniel,
  paintEnergy,
  paintFlashlight,
  paintGum,
  paintHale,
  paintNewspaper,
  paintNoodles,
  paintNoor,
  paintOranges,
  paintRay,
  paintSlip,
  paintVan,
  paintWater,
} from '../art/peopleArt';
import { paintStore } from '../art/storeArt';
import { BACKROOM_STAGE } from '../store/backroom';
import { paintTitle } from '../art/titleArt';
import type { Ctx } from '../art/paint';

/** Texture scale of the title art (it is cover-fitted, so it needs a little less). */
export const TITLE_ART_SCALE = Math.min(ART_SCALE, 1.25);

/**
 * Paints the placeholder art into textures (a few milliseconds, no files to download), then
 * opens the title screen. Real art can later be loaded here under the same keys.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  create(): void {
    this.paint('store', STAGE.width, STAGE.height, ART_SCALE, paintStore);
    this.paint('backroom', BACKROOM_STAGE.width, BACKROOM_STAGE.height, ART_SCALE, paintBackroom);
    this.paint('title', TITLE_STAGE.width, TITLE_STAGE.height, TITLE_ART_SCALE, paintTitle);
    this.paint('person-daniel', PERSON_BOX.w, PERSON_BOX.h, ART_SCALE, paintDaniel);
    this.paint('person-hale', PERSON_BOX.w, PERSON_BOX.h, ART_SCALE, paintHale);
    this.paint('person-noor', PERSON_BOX.w, PERSON_BOX.h, ART_SCALE, paintNoor);
    this.paint('person-ray', PERSON_BOX.w, PERSON_BOX.h, ART_SCALE, paintRay);
    this.paint('item-gum', ITEM_BOX.gum.w, ITEM_BOX.gum.h, ART_SCALE, paintGum);
    const more: [keyof typeof MORE_ITEM_BOX, (ctx: Ctx) => void][] = [
      ['catfood', paintCatfood],
      ['oranges', paintOranges],
      ['newspaper', paintNewspaper],
      ['noodles', paintNoodles],
      ['energy', paintEnergy],
      ['bandages', paintBandages],
      ['flashlight', paintFlashlight],
      ['water', paintWater],
    ];
    for (const [key, painter] of more) this.paint(`item-${key}`, MORE_ITEM_BOX[key].w, MORE_ITEM_BOX[key].h, ART_SCALE, painter);
    this.paint('note-slip', SLIP_BOX.w, SLIP_BOX.h, ART_SCALE, paintSlip);
    this.paint('van', VAN_BOX.w, VAN_BOX.h, ART_SCALE, paintVan);
    // The coffee's steam rises above its box: paint it 10 units lower.
    this.paint('item-coffee', ITEM_BOX.coffee.w, ITEM_BOX.coffee.h + 10, ART_SCALE, (ctx) => {
      ctx.translate(0, 10);
      paintCoffee(ctx);
    });
    this.scene.start(SCENES.title);
  }

  private paint(key: string, w: number, h: number, scale: number, painter: (ctx: Ctx) => void): void {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, Math.round(w * scale), Math.round(h * scale));
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.scale(scale, scale);
    painter(ctx);
    tex.refresh();
  }
}
