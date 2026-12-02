import type Phaser from 'phaser';
import { ART_SCALE, COLORS, STAGE, TITLE_STAGE } from '../config';
import { BACKROOM_STAGE } from '../store/backroom';
import { paintBackroom } from './backroomArt';
import { withAlpha, type Ctx, type Words } from './paint';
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
} from './peopleArt';
import { paintStore } from './storeArt';
import { paintTitle } from './titleArt';

/** Texture scale of the title art (it is cover-fitted, so it needs a little less). */
export const TITLE_ART_SCALE = Math.min(ART_SCALE, 1.25);

interface Art {
  key: string;
  w: number;
  h: number;
  scale: number;
  paint: (ctx: Ctx, words: Words) => void;
  /** It has signs with words on them: painted again when the language changes. */
  words?: boolean;
}

/**
 * Every placeholder texture, painted in code (a few milliseconds, no files to download). Real art
 * can later be loaded under the same keys.
 */
const ART: Art[] = [
  { key: 'store', w: STAGE.width, h: STAGE.height, scale: ART_SCALE, paint: paintStore, words: true },
  { key: 'backroom', w: BACKROOM_STAGE.width, h: BACKROOM_STAGE.height, scale: ART_SCALE, paint: paintBackroom, words: true },
  { key: 'title', w: TITLE_STAGE.width, h: TITLE_STAGE.height, scale: TITLE_ART_SCALE, paint: paintTitle },
  { key: 'person-daniel', w: PERSON_BOX.w, h: PERSON_BOX.h, scale: ART_SCALE, paint: paintDaniel },
  { key: 'person-hale', w: PERSON_BOX.w, h: PERSON_BOX.h, scale: ART_SCALE, paint: paintHale },
  { key: 'person-noor', w: PERSON_BOX.w, h: PERSON_BOX.h, scale: ART_SCALE, paint: paintNoor },
  { key: 'person-ray', w: PERSON_BOX.w, h: PERSON_BOX.h, scale: ART_SCALE, paint: paintRay },
  { key: 'item-gum', w: ITEM_BOX.gum.w, h: ITEM_BOX.gum.h, scale: ART_SCALE, paint: paintGum },
  ...(
    [
      ['catfood', paintCatfood],
      ['oranges', paintOranges],
      ['newspaper', paintNewspaper],
      ['noodles', paintNoodles],
      ['energy', paintEnergy],
      ['bandages', paintBandages],
      ['flashlight', paintFlashlight],
      ['water', paintWater],
    ] as [keyof typeof MORE_ITEM_BOX, (ctx: Ctx) => void][]
  ).map(([key, paint]) => ({ key: `item-${key}`, w: MORE_ITEM_BOX[key].w, h: MORE_ITEM_BOX[key].h, scale: ART_SCALE, paint })),
  { key: 'note-slip', w: SLIP_BOX.w, h: SLIP_BOX.h, scale: ART_SCALE, paint: paintSlip },
  { key: 'van', w: VAN_BOX.w, h: VAN_BOX.h, scale: ART_SCALE, paint: paintVan },
  // The coffee's steam rises above its box: paint it 10 units lower.
  {
    key: 'item-coffee',
    w: ITEM_BOX.coffee.w,
    h: ITEM_BOX.coffee.h + 10,
    scale: ART_SCALE,
    paint: (ctx) => {
      ctx.translate(0, 10);
      paintCoffee(ctx);
    },
  },
  // The night closing in at the edges of the view, stretched over the camera (RoomScene).
  { key: 'vignette', w: 256, h: 256, scale: 1, paint: paintVignette },
];

function paintVignette(ctx: Ctx): void {
  const night = `#${COLORS.night.toString(16).padStart(6, '0')}`;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 181);
  g.addColorStop(0, withAlpha(night, 0));
  g.addColorStop(0.4, withAlpha(night, 0));
  g.addColorStop(0.68, withAlpha(night, 0.2));
  g.addColorStop(0.86, withAlpha(night, 0.4));
  g.addColorStop(1, withAlpha(night, 0.62));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
}

function paintInto(tex: Phaser.Textures.CanvasTexture, art: Art, words: Words): void {
  const ctx = tex.getContext();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, tex.width, tex.height);
  // Painters leave state behind (line caps, fonts): a repaint must start from the defaults too.
  ctx.save();
  ctx.setTransform(art.scale, 0, 0, art.scale, 0, 0);
  art.paint(ctx, words);
  ctx.restore();
  tex.refresh();
}

/** Paints every texture that does not exist yet. */
export function paintAllArt(textures: Phaser.Textures.TextureManager, words: Words): void {
  for (const art of ART) {
    if (textures.exists(art.key)) continue;
    const tex = textures.createCanvas(art.key, Math.round(art.w * art.scale), Math.round(art.h * art.scale));
    if (tex) paintInto(tex, art, words);
  }
}

/** The language changed: paints the textures with signs again, in place (images keep showing them). */
export function repaintSigns(textures: Phaser.Textures.TextureManager, words: Words): void {
  for (const art of ART) {
    if (!art.words || !textures.exists(art.key)) continue;
    const tex = textures.get(art.key);
    if ('getContext' in tex && typeof tex.getContext === 'function') paintInto(tex as Phaser.Textures.CanvasTexture, art, words);
  }
}
