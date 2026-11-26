import { COLORS, FONT_UI } from '../config';
import { roundRect, text, type Ctx } from './paint';

/**
 * Placeholder customers and the things they buy. Simple readable silhouettes, no detailed faces
 * (MVP rule). Each painter draws in world units inside its own box; feet at the bottom center.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

export const PERSON_BOX = { w: 150, h: 340 } as const;

/** The man in the blue jacket: tall, calm, closed umbrella, rain on his shoulders. */
export function paintDaniel(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  const blue = '#2d4f7e';
  const blueDark = '#1f3a5f';
  // Shadow under the feet.
  ctx.fillStyle = 'rgba(40, 25, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, 334, 46, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and shoes.
  roundRect(ctx, { x: cx - 26, y: 212, w: 22, h: 118 }, 6, '#262d38');
  roundRect(ctx, { x: cx + 4, y: 212, w: 22, h: 118 }, 6, '#2c3440');
  roundRect(ctx, { x: cx - 32, y: 322, w: 30, h: 12 }, 5, '#15181d');
  roundRect(ctx, { x: cx + 2, y: 322, w: 30, h: 12 }, 5, '#15181d');
  // Jacket.
  roundRect(ctx, { x: cx - 40, y: 92, w: 80, h: 136 }, 18, blue);
  roundRect(ctx, { x: cx - 40, y: 92, w: 30, h: 136 }, 16, blueDark);
  ctx.fillStyle = '#c9d6e6';
  ctx.fillRect(cx - 1, 104, 2, 120);
  // Collar.
  ctx.fillStyle = blueDark;
  ctx.beginPath();
  ctx.moveTo(cx - 26, 92);
  ctx.lineTo(cx, 116);
  ctx.lineTo(cx + 26, 92);
  ctx.closePath();
  ctx.fill();
  // Arms: the near one holds the umbrella.
  roundRect(ctx, { x: cx - 52, y: 100, w: 22, h: 118 }, 11, blueDark);
  roundRect(ctx, { x: cx + 32, y: 100, w: 22, h: 112 }, 11, blue);
  ctx.fillStyle = '#d4a27a';
  ctx.beginPath();
  ctx.arc(cx + 43, 216, 10, 0, Math.PI * 2);
  ctx.fill();
  // Closed umbrella.
  ctx.strokeStyle = '#121519';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 46, 204);
  ctx.lineTo(cx + 58, 330);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 38, 204, 8, Math.PI * 1.1, Math.PI * 1.95);
  ctx.stroke();
  ctx.fillStyle = '#1b2026';
  ctx.beginPath();
  ctx.moveTo(cx + 47, 230);
  ctx.lineTo(cx + 62, 300);
  ctx.lineTo(cx + 52, 302);
  ctx.closePath();
  ctx.fill();
  // Neck and head: no face details, just a calm tilt.
  ctx.fillStyle = '#c99872';
  ctx.fillRect(cx - 8, 72, 16, 24);
  ctx.fillStyle = '#d4a27a';
  ctx.beginPath();
  ctx.ellipse(cx + 2, 52, 26, 32, 0.05, 0, Math.PI * 2);
  ctx.fill();
  // Short dark hair.
  ctx.fillStyle = '#2a2420';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 34, 28, 20, 0.05, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 27, 32, 8, 22);
  // Rain on the shoulders.
  ctx.fillStyle = 'rgba(200, 225, 245, 0.75)';
  for (const [x, y] of [[cx - 30, 104], [cx - 14, 98], [cx + 18, 102], [cx + 30, 110], [cx - 24, 130], [cx + 24, 140]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const ITEM_BOX = {
  gum: { w: 50, h: 40 },
  coffee: { w: 44, h: 62 },
} as const;

export function paintGum(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 46, h: 32 }, 5, hex(COLORS.paper), '#9aa29a', 2);
  roundRect(ctx, { x: 2, y: 6, w: 46, h: 12 }, 5, '#3fb58a');
  text(ctx, 'MINT', 25, 28, `700 11px ${FONT_UI}`, hex(COLORS.green));
}

export function paintCoffee(ctx: Ctx): void {
  ctx.fillStyle = '#f2efe6';
  ctx.beginPath();
  ctx.moveTo(6, 14);
  ctx.lineTo(38, 14);
  ctx.lineTo(34, 60);
  ctx.lineTo(10, 60);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8b2a2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hex(COLORS.green);
  ctx.fillRect(8, 30, 28, 12);
  roundRect(ctx, { x: 3, y: 6, w: 38, h: 10 }, 4, '#3a3a3a');
  // A little steam.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 4);
  ctx.quadraticCurveTo(14, -2, 20, -8);
  ctx.stroke();
}

// More customers. Same box, feet at the bottom center.

function shadow(ctx: Ctx, cx: number): void {
  ctx.fillStyle = 'rgba(40, 25, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, 334, 44, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function head(ctx: Ctx, cx: number, y: number, skin: string, rx = 24, ry = 29): void {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Mrs. Hale: small, cardigan, grey bun, tote bag. */
export function paintHale(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  shadow(ctx, cx);
  roundRect(ctx, { x: cx - 30, y: 250, w: 60, h: 78 }, 10, '#5b4a62');
  roundRect(ctx, { x: cx - 26, y: 320, w: 22, h: 12 }, 5, '#2a2220');
  roundRect(ctx, { x: cx + 4, y: 320, w: 22, h: 12 }, 5, '#2a2220');
  roundRect(ctx, { x: cx - 38, y: 130, w: 76, h: 130 }, 20, '#a8674b');
  roundRect(ctx, { x: cx - 38, y: 130, w: 24, h: 130 }, 18, '#8c5540');
  ctx.fillStyle = '#e9dcc4';
  ctx.fillRect(cx - 4, 140, 8, 110);
  roundRect(ctx, { x: cx - 50, y: 140, w: 20, h: 100 }, 10, '#8c5540');
  roundRect(ctx, { x: cx + 30, y: 140, w: 20, h: 96 }, 10, '#a8674b');
  // Tote bag.
  roundRect(ctx, { x: cx + 26, y: 210, w: 44, h: 52 }, 6, '#d8cfa8', '#a99f78', 2);
  ctx.strokeStyle = '#a99f78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx + 48, 212, 14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9957a';
  ctx.fillRect(cx - 7, 114, 14, 20);
  head(ctx, cx + 1, 96, '#d9ab8c', 23, 27);
  // Grey hair and bun.
  ctx.fillStyle = '#b9b6b0';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 82, 25, 17, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - 8, 64, 11, 0, Math.PI * 2);
  ctx.fill();
}

/** The student: hoodie, backpack straps, headphones round the neck. */
export function paintNoor(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  shadow(ctx, cx);
  roundRect(ctx, { x: cx - 24, y: 214, w: 20, h: 114 }, 6, '#3b4560');
  roundRect(ctx, { x: cx + 4, y: 214, w: 20, h: 114 }, 6, '#434d6a');
  roundRect(ctx, { x: cx - 28, y: 320, w: 26, h: 12 }, 5, '#e9e4da');
  roundRect(ctx, { x: cx + 2, y: 320, w: 26, h: 12 }, 5, '#e9e4da');
  // Backpack behind.
  roundRect(ctx, { x: cx - 46, y: 110, w: 30, h: 90 }, 10, '#2c6f62');
  roundRect(ctx, { x: cx - 36, y: 100, w: 72, h: 124 }, 18, '#e0a04a');
  roundRect(ctx, { x: cx - 36, y: 100, w: 22, h: 124 }, 16, '#c98a36');
  ctx.fillStyle = '#2c6f62';
  ctx.fillRect(cx - 20, 104, 7, 90);
  ctx.fillRect(cx + 13, 104, 7, 90);
  roundRect(ctx, { x: cx - 48, y: 110, w: 18, h: 100 }, 9, '#c98a36');
  roundRect(ctx, { x: cx + 30, y: 110, w: 18, h: 96 }, 9, '#e0a04a');
  ctx.fillStyle = '#a77553';
  ctx.fillRect(cx - 7, 82, 14, 22);
  // Headphones round the neck.
  ctx.strokeStyle = '#1b1f27';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, 98, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  head(ctx, cx + 1, 60, '#b88461', 23, 28);
  // Dark hair, tied back.
  ctx.fillStyle = '#1e1714';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 46, 26, 19, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 26, 44, 8, 26);
}

/** Ray: soaked yellow rain jacket, cap, van keys. */
export function paintRay(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  shadow(ctx, cx);
  roundRect(ctx, { x: cx - 26, y: 220, w: 22, h: 108 }, 6, '#2f3a2c');
  roundRect(ctx, { x: cx + 4, y: 220, w: 22, h: 108 }, 6, '#36412f');
  roundRect(ctx, { x: cx - 32, y: 320, w: 30, h: 12 }, 5, '#1a1612');
  roundRect(ctx, { x: cx + 2, y: 320, w: 30, h: 12 }, 5, '#1a1612');
  roundRect(ctx, { x: cx - 42, y: 96, w: 84, h: 140 }, 18, '#e3b62f');
  roundRect(ctx, { x: cx - 42, y: 96, w: 28, h: 140 }, 16, '#c99c22');
  ctx.fillStyle = '#a8a8a8';
  ctx.fillRect(cx - 42, 170, 84, 8);
  roundRect(ctx, { x: cx - 54, y: 104, w: 22, h: 116 }, 11, '#c99c22');
  roundRect(ctx, { x: cx + 32, y: 104, w: 22, h: 112 }, 11, '#e3b62f');
  // Name patch.
  roundRect(ctx, { x: cx + 6, y: 120, w: 28, h: 14 }, 3, hex(COLORS.paper));
  text(ctx, 'RAY', cx + 20, 127, `700 9px ${FONT_UI}`, hex(COLORS.text));
  // Keys in hand.
  ctx.fillStyle = '#b8a14a';
  ctx.fillRect(cx + 38, 216, 10, 16);
  ctx.fillStyle = '#8b6a4f';
  ctx.fillRect(cx - 7, 78, 14, 22);
  head(ctx, cx + 1, 58, '#8b6a4f', 24, 28);
  // Cap.
  ctx.fillStyle = '#2a3b5c';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 42, 27, 16, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, { x: cx - 4, y: 38, w: 40, h: 8 }, 4, '#22304a');
  // Rain on the jacket.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (const [x, y] of [[cx - 26, 110], [cx - 6, 120], [cx + 20, 150], [cx - 20, 200], [cx + 30, 190]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const MORE_ITEM_BOX = {
  catfood: { w: 40, h: 30 },
  oranges: { w: 50, h: 30 },
  newspaper: { w: 50, h: 22 },
  noodles: { w: 46, h: 40 },
  energy: { w: 26, h: 54 },
  bandages: { w: 44, h: 30 },
  flashlight: { w: 50, h: 22 },
  water: { w: 24, h: 60 },
} as const;

export function paintCatfood(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 4, w: 36, h: 24 }, 4, '#c9cfd3', '#8e979e', 2);
  roundRect(ctx, { x: 4, y: 10, w: 32, h: 12 }, 2, '#e08a3a');
  text(ctx, 'CAT', 20, 16, `700 8px ${FONT_UI}`, '#fff');
}

export function paintOranges(ctx: Ctx): void {
  for (const x of [14, 34]) {
    ctx.fillStyle = '#ef8a24';
    ctx.beginPath();
    ctx.arc(x, 17, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8a3a';
    ctx.fillRect(x - 2, 3, 4, 5);
  }
}

export function paintNewspaper(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 2, w: 46, h: 18 }, 2, '#ece6d6', '#b9b2a0', 1.5);
  ctx.fillStyle = '#6b6658';
  for (let y = 6; y < 18; y += 4) ctx.fillRect(6, y, 36, 1.5);
}

export function paintNoodles(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 42, h: 32 }, 6, '#d8402f', '#a52b1e', 2);
  roundRect(ctx, { x: 6, y: 12, w: 34, h: 12 }, 3, '#ffe3a8');
  text(ctx, 'HOT!', 23, 18, `700 9px ${FONT_UI}`, '#a52b1e');
}

export function paintEnergy(ctx: Ctx): void {
  roundRect(ctx, { x: 3, y: 2, w: 20, h: 50 }, 5, '#25b6c8', '#16808d', 2);
  roundRect(ctx, { x: 3, y: 18, w: 20, h: 14 }, 2, '#111');
  text(ctx, 'ZAP', 13, 25, `700 7px ${FONT_UI}`, '#f5e04a');
}

export function paintBandages(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 4, w: 40, h: 24 }, 3, hex(COLORS.paper), '#b9b2a0', 1.5);
  ctx.fillStyle = hex(COLORS.green);
  ctx.fillRect(18, 8, 8, 16);
  ctx.fillRect(14, 12, 16, 8);
}

export function paintFlashlight(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 34, h: 12 }, 5, '#2d3238');
  roundRect(ctx, { x: 32, y: 3, w: 16, h: 18 }, 4, '#4a525a');
  ctx.fillStyle = '#f6e7a6';
  ctx.fillRect(46, 6, 2, 12);
}

export function paintWater(ctx: Ctx): void {
  roundRect(ctx, { x: 3, y: 10, w: 18, h: 48 }, 6, 'rgba(180, 220, 240, 0.9)', '#7aa6c2', 1.5);
  roundRect(ctx, { x: 7, y: 2, w: 10, h: 10 }, 2, '#2c6fae');
  ctx.fillStyle = '#5c8fb8';
  ctx.fillRect(3, 26, 18, 10);
}

export const SLIP_BOX = { w: 44, h: 26 } as const;

export function paintSlip(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 2, w: 40, h: 22 }, 2, '#fff5c4', '#c9b86a', 1.5);
  ctx.fillStyle = '#8a7c3e';
  for (let y = 7; y < 22; y += 4) ctx.fillRect(6, y, 30, 1.2);
  ctx.fillStyle = hex(COLORS.danger);
  ctx.fillRect(6, 19, 22, 1.6);
}

export const VAN_BOX = { w: 190, h: 96 } as const;

/** Ray's delivery van, seen through the window under the street light. */
export function paintVan(ctx: Ctx): void {
  roundRect(ctx, { x: 6, y: 14, w: 150, h: 64 }, 8, '#d9dcd6');
  roundRect(ctx, { x: 120, y: 30, w: 62, h: 48 }, 10, '#c9ccc4');
  roundRect(ctx, { x: 136, y: 36, w: 36, h: 20 }, 4, '#1c2a3a');
  ctx.fillStyle = '#e3b62f';
  ctx.fillRect(6, 44, 150, 10);
  text(ctx, 'RAPID PARCEL', 70, 32, `700 13px ${FONT_UI}`, '#2a3b5c');
  for (const x of [38, 140]) {
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.arc(x, 80, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d666d';
    ctx.beginPath();
    ctx.arc(x, 80, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff1b8';
  ctx.fillRect(178, 60, 6, 8);
}
