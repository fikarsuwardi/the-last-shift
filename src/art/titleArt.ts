import { COLORS, FONT_DISPLAY, STORE_NAME, TITLE_STAGE } from '../config';
import { fillRect, glow, roundRect, seeded, text, vGradient, type Ctx } from './paint';

/**
 * Placeholder art for the title screen: Evergreen 24 from across the rainy street at night. The
 * store sits low and centered, so the title text has the sky and a portrait crop still shows the
 * door.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

export const TITLE_GROUND_Y = 690;

export function paintTitle(ctx: Ctx): void {
  const { width: W, height: H } = TITLE_STAGE;
  const interior = hex(COLORS.interior);
  const green = hex(COLORS.green);
  const paper = hex(COLORS.paper);

  // Sky and city.
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, vGradient(ctx, 0, H, [[0, '#070d18'], [0.6, hex(COLORS.night)], [1, '#0c1422']]));
  const rand = seeded(3);
  let x = -20;
  while (x < W) {
    const w = 90 + rand() * 120;
    const top = 140 + rand() * 200;
    fillRect(ctx, { x, y: top, w: w - 8, h: TITLE_GROUND_Y - top }, '#0b1424');
    for (let wy = top + 20; wy < TITLE_GROUND_Y - 60; wy += 38) {
      for (let wx = x + 12; wx < x + w - 24; wx += 26) {
        if (rand() < 0.08) fillRect(ctx, { x: wx, y: wy, w: 12, h: 16 }, 'rgba(255,233,168,0.4)');
      }
    }
    x += w;
  }

  // The store front.
  const store = { x: 470, y: 380, w: 660, h: TITLE_GROUND_Y - 380 };
  glow(ctx, store.x + store.w / 2, store.y + 170, 520, interior, 0.22, 0.6);
  fillRect(ctx, store, '#1b2a2a');
  roundRect(ctx, { x: store.x - 14, y: store.y - 70, w: store.w + 28, h: 76 }, 6, green, '#155a44', 3);
  glow(ctx, store.x + store.w / 2, store.y - 32, 300, '#2f9c77', 0.35, 0.3);
  text(ctx, STORE_NAME, store.x + store.w / 2, store.y - 30, `400 52px ${FONT_DISPLAY}`, paper);

  // Big warm windows with shelf silhouettes, and the door.
  const winY = store.y + 34;
  const winH = store.h - 34;
  const windows = [
    { x: store.x + 24, y: winY, w: 250, h: winH },
    { x: store.x + 386, y: winY, w: 250, h: winH },
  ];
  for (const win of windows) {
    fillRect(ctx, win, vGradient(ctx, win.y, win.y + win.h, [[0, '#fff1c2'], [1, interior]]));
    for (let s = 0; s < 3; s++) fillRect(ctx, { x: win.x + 24 + s * 78, y: win.y + 90, w: 56, h: win.h - 90 }, 'rgba(120,90,40,0.35)');
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#26332f';
    ctx.strokeRect(win.x, win.y, win.w, win.h);
  }
  const door = { x: store.x + 290, y: store.y + 60, w: 80, h: store.h - 60 };
  fillRect(ctx, door, vGradient(ctx, door.y, door.y + door.h, [[0, '#fff6d6'], [1, interior]]));
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#26332f';
  ctx.strokeRect(door.x, door.y, door.w, door.h);
  // A lone figure at the counter, seen through the glass.
  roundRect(ctx, { x: store.x + 470, y: winY + 70, w: 34, h: 110 }, 14, 'rgba(40,30,20,0.55)');
  ctx.beginPath();
  ctx.arc(store.x + 487, winY + 56, 16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,30,20,0.55)';
  ctx.fill();

  // Pavement, road, reflections.
  fillRect(ctx, { x: 0, y: TITLE_GROUND_Y, w: W, h: 24 }, '#1a2433');
  fillRect(ctx, { x: 0, y: TITLE_GROUND_Y + 24, w: W, h: H - TITLE_GROUND_Y - 24 }, vGradient(ctx, TITLE_GROUND_Y + 24, H, [[0, '#121c2b'], [1, '#0a111c']]));
  for (const win of [...windows, door]) {
    fillRect(ctx, { x: win.x + 10, y: TITLE_GROUND_Y + 30, w: win.w - 20, h: 140 }, vGradient(ctx, TITLE_GROUND_Y + 30, TITLE_GROUND_Y + 170, [[0, 'rgba(255,233,168,0.28)'], [1, 'rgba(255,233,168,0)']]));
  }
  for (let i = 0; i < 14; i++) fillRect(ctx, { x: 40 + i * 116, y: H - 70, w: 70, h: 18 }, 'rgba(247,244,236,0.14)');

  // Street lamp on the right.
  fillRect(ctx, { x: 1300, y: 300, w: 10, h: TITLE_GROUND_Y - 300 }, '#060b14');
  fillRect(ctx, { x: 1270, y: 294, w: 60, h: 10 }, '#060b14');
  glow(ctx, 1290, 320, 240, interior, 0.3);
  fillRect(ctx, { x: 1278, y: TITLE_GROUND_Y + 30, w: 34, h: 150 }, 'rgba(255,233,168,0.12)');

  // Rain haze.
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, 'rgba(58,90,120,0.12)');
}
