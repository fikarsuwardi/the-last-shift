import { COLORS, FONT_UI } from '../config';
import { contactShadow, glow, roundRect, shadeOver, text, type Ctx } from './paint';

/**
 * Placeholder customers and the things they buy: readable silhouettes with simple faces, lit
 * from the ceiling tubes (brighter on top, one side in shade). Each painter draws in world units
 * inside its own box; feet at the bottom center.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

export const PERSON_BOX = { w: 150, h: 340 } as const;

// Shared pieces.

/** Light over the finished figure, then its shadow on the floor behind it. */
function finishFigure(ctx: Ctx, cx: number): void {
  shadeOver(ctx, { x: 0, y: 0, w: PERSON_BOX.w, h: PERSON_BOX.h }, 0.08, 0.3, 0.16, 'left');
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  contactShadow(ctx, cx, 333, 100, 0.5, 8);
  ctx.restore();
}

/** Ears first, then the head over them. */
function head(ctx: Ctx, cx: number, y: number, skin: string, shade: string, rx = 24, ry = 29): void {
  ctx.fillStyle = shade;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * (rx - 1), y + 3, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // The jaw and the far cheek in shade.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.95, y + ry * 0.2, rx * 0.45, ry * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface FaceStyle {
  hair: string;
  shade: string;
  /** Mouth: a straight line, a small smile, or tight and worried. */
  mouth: 'calm' | 'smile' | 'tense';
  glasses?: boolean;
  /** Tired eyes (bags under them). */
  tired?: boolean;
  /** Brows raised a little: nervous. */
  raised?: boolean;
}

function face(ctx: Ctx, cx: number, y: number, ry: number, f: FaceStyle): void {
  const ey = y + ry * 0.1;
  const gap = ry * 0.32;
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ex = cx + side * gap;
    ctx.fillStyle = '#1f1a17';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 2.3, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(ex + 0.3, ey - 1.6, 1, 1);
    // Brows: the inner ends go up when worried.
    ctx.strokeStyle = f.hair;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const by = ey - (f.raised ? 9 : 7);
    ctx.moveTo(ex - side * 4.5, by - (f.raised ? 2 : 0));
    ctx.lineTo(ex + side * 4.5, by + (f.raised ? 1 : 0));
    ctx.stroke();
    if (f.tired) {
      ctx.strokeStyle = f.shade;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 4, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }
  // Nose.
  ctx.strokeStyle = f.shade;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx + 1, ey + 3);
  ctx.quadraticCurveTo(cx + 4, ey + ry * 0.32, cx - 1, ey + ry * 0.36);
  ctx.stroke();
  // Mouth.
  const my = y + ry * 0.58;
  ctx.strokeStyle = '#7a4636';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  if (f.mouth === 'smile') {
    ctx.moveTo(cx - 6, my - 1);
    ctx.quadraticCurveTo(cx, my + 3, cx + 6, my - 1);
  } else if (f.mouth === 'tense') {
    ctx.moveTo(cx - 5, my + 1);
    ctx.quadraticCurveTo(cx, my - 1.5, cx + 5, my + 1);
  } else {
    ctx.moveTo(cx - 5, my);
    ctx.lineTo(cx + 5, my);
  }
  ctx.stroke();
  if (f.glasses) {
    ctx.strokeStyle = '#5a4636';
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * gap, ey, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - gap + 6, ey);
    ctx.lineTo(cx + gap - 6, ey);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * gap + 2, ey - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function hand(ctx: Ctx, x: number, y: number, skin: string, r = 9): void {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y + r * 0.2, r * 0.5, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A strand of light on the top of the hair. */
function hairShine(ctx: Ctx, cx: number, y: number, rx: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(cx + 2, y, rx, rx * 0.55, 0, Math.PI * 1.3, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

function shoes(ctx: Ctx, cx: number, color: string, sole: string, w = 30): void {
  for (const x of [cx - w - 2, cx + 2]) {
    roundRect(ctx, { x, y: 320, w, h: 12 }, 5, color);
    roundRect(ctx, { x, y: 328, w, h: 4 }, 2, sole);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 6, 322, w - 14, 2);
  }
}

function raindrops(ctx: Ctx, drops: number[][]): void {
  for (const [x, y] of drops) {
    ctx.fillStyle = 'rgba(200,225,245,0.7)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2.4, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x - 1, y - 2.5, 1.2, 1.2);
  }
}

/** The man in the blue jacket: tall, calm, closed umbrella, rain on his shoulders. */
export function paintDaniel(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  const blue = '#2d4f7e';
  const blueDark = '#1f3a5f';
  const skin = '#d4a27a';
  const skinShade = '#b3825d';
  // Legs with a crease, and shoes.
  roundRect(ctx, { x: cx - 26, y: 212, w: 22, h: 118 }, 6, '#262d38');
  roundRect(ctx, { x: cx + 4, y: 212, w: 22, h: 118 }, 6, '#2c3440');
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(cx - 16, 226, 2, 96);
  ctx.fillRect(cx + 14, 226, 2, 96);
  shoes(ctx, cx, '#15181d', '#2c2f34');
  // Jacket: shell, the shaded half, zip, pockets, hem.
  roundRect(ctx, { x: cx - 40, y: 92, w: 80, h: 136 }, 18, blue);
  roundRect(ctx, { x: cx - 40, y: 92, w: 30, h: 136 }, 16, blueDark);
  ctx.fillStyle = '#c9d6e6';
  ctx.fillRect(cx - 1, 104, 2, 120);
  ctx.fillStyle = '#9fb0c6';
  ctx.fillRect(cx - 3, 104, 6, 6);
  ctx.strokeStyle = '#18304f';
  ctx.lineWidth = 2;
  for (const px of [cx - 30, cx + 10]) {
    ctx.beginPath();
    ctx.moveTo(px, 172);
    ctx.lineTo(px + 20, 172);
    ctx.stroke();
  }
  roundRect(ctx, { x: cx - 40, y: 214, w: 80, h: 14 }, 6, '#24436c');
  // Shirt collar at the neck, then the jacket collar.
  ctx.fillStyle = skinShade;
  ctx.fillRect(cx - 8, 72, 16, 24);
  ctx.fillStyle = '#e6e2da';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 92);
  ctx.lineTo(cx, 106);
  ctx.lineTo(cx + 12, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = blueDark;
  ctx.beginPath();
  ctx.moveTo(cx - 28, 90);
  ctx.lineTo(cx - 4, 118);
  ctx.lineTo(cx - 12, 92);
  ctx.closePath();
  ctx.moveTo(cx + 28, 90);
  ctx.lineTo(cx + 4, 118);
  ctx.lineTo(cx + 12, 92);
  ctx.closePath();
  ctx.fill();
  // Arms with cuffs: the far one hangs, the near one holds the umbrella.
  roundRect(ctx, { x: cx - 52, y: 100, w: 22, h: 118 }, 11, blueDark);
  roundRect(ctx, { x: cx + 32, y: 100, w: 22, h: 112 }, 11, blue);
  roundRect(ctx, { x: cx - 52, y: 204, w: 22, h: 10 }, 4, '#18304f');
  roundRect(ctx, { x: cx + 32, y: 198, w: 22, h: 10 }, 4, '#24436c');
  hand(ctx, cx - 41, 222, skinShade);
  // Closed umbrella, tied, with a hooked handle.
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
  ctx.lineTo(cx + 63, 300);
  ctx.lineTo(cx + 51, 303);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a4350';
  ctx.fillRect(cx + 51, 262, 9, 4);
  ctx.strokeStyle = 'rgba(200,225,245,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 50, 236);
  ctx.lineTo(cx + 61, 296);
  ctx.stroke();
  hand(ctx, cx + 43, 214, skin, 10);
  // Head, short dark hair, a calm face.
  head(ctx, cx + 2, 52, skin, skinShade, 26, 32);
  ctx.fillStyle = '#2a2420';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 34, 28, 20, 0.05, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 27, 32, 8, 22);
  ctx.fillRect(cx + 21, 32, 7, 12);
  hairShine(ctx, cx, 30, 20, 'rgba(255,255,255,0.18)');
  face(ctx, cx + 3, 54, 32, { hair: '#2a2420', shade: skinShade, mouth: 'calm' });
  raindrops(ctx, [[cx - 30, 104], [cx - 14, 98], [cx + 18, 102], [cx + 30, 110], [cx - 24, 130], [cx + 24, 140], [cx + 40, 120]]);
  finishFigure(ctx, cx);
}

export const ITEM_BOX = {
  gum: { w: 50, h: 40 },
  coffee: { w: 44, h: 62 },
} as const;

/** Light from above on a small item, inside its own shape. */
function litItem(ctx: Ctx, w: number, h: number): void {
  shadeOver(ctx, { x: 0, y: 0, w, h }, 0.18, 0.22, 0.12, 'left');
}

export function paintGum(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 46, h: 32 }, 5, hex(COLORS.paper), '#9aa29a', 2);
  roundRect(ctx, { x: 2, y: 6, w: 46, h: 12 }, 5, '#3fb58a');
  text(ctx, 'MINT', 25, 28, `700 11px ${FONT_UI}`, hex(COLORS.green));
  litItem(ctx, ITEM_BOX.gum.w, ITEM_BOX.gum.h);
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
  // Sleeve and lid.
  ctx.fillStyle = '#a0764e';
  ctx.beginPath();
  ctx.moveTo(8, 26);
  ctx.lineTo(36, 26);
  ctx.lineTo(35, 46);
  ctx.lineTo(9, 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hex(COLORS.green);
  ctx.fillRect(9, 32, 26, 8);
  roundRect(ctx, { x: 3, y: 6, w: 38, h: 10 }, 4, '#3a3a3a');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(6, 7, 30, 2);
  litItem(ctx, ITEM_BOX.coffee.w, ITEM_BOX.coffee.h);
  // A little steam.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 4);
  ctx.quadraticCurveTo(14, -2, 20, -8);
  ctx.stroke();
}

// More customers. Same box, feet at the bottom center.

/** Mrs. Hale: small, cardigan, grey bun, glasses, tote bag. */
export function paintHale(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  const skin = '#d9ab8c';
  const skinShade = '#b98a6c';
  // Skirt with pleats, stockings, shoes.
  ctx.fillStyle = '#c9b8a6';
  ctx.fillRect(cx - 22, 300, 16, 22);
  ctx.fillRect(cx + 6, 300, 16, 22);
  roundRect(ctx, { x: cx - 30, y: 250, w: 60, h: 62 }, 10, '#5b4a62');
  ctx.strokeStyle = 'rgba(30,20,35,0.35)';
  ctx.lineWidth = 2;
  for (const px of [cx - 15, cx, cx + 15]) {
    ctx.beginPath();
    ctx.moveTo(px, 262);
    ctx.lineTo(px + (px - cx) * 0.15, 310);
    ctx.stroke();
  }
  shoes(ctx, cx, '#2a2220', '#3d3330', 22);
  // Cardigan: body, shaded half, blouse, buttons, pockets.
  roundRect(ctx, { x: cx - 38, y: 130, w: 76, h: 130 }, 20, '#a8674b');
  roundRect(ctx, { x: cx - 38, y: 130, w: 24, h: 130 }, 18, '#8c5540');
  ctx.fillStyle = '#e9dcc4';
  ctx.fillRect(cx - 6, 140, 12, 110);
  for (let by = 150; by < 250; by += 22) {
    ctx.fillStyle = '#5e3a2a';
    ctx.beginPath();
    ctx.arc(cx + 9, by, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,35,20,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 32, 206, 18, 16);
  ctx.strokeRect(cx + 14, 206, 18, 16);
  // Knit ribbing at the hem.
  for (let rx = cx - 34; rx < cx + 36; rx += 4) {
    ctx.fillStyle = 'rgba(70,35,20,0.25)';
    ctx.fillRect(rx, 248, 1.5, 10);
  }
  roundRect(ctx, { x: cx - 50, y: 140, w: 20, h: 100 }, 10, '#8c5540');
  roundRect(ctx, { x: cx + 30, y: 140, w: 20, h: 96 }, 10, '#a8674b');
  hand(ctx, cx - 40, 244, skinShade, 8);
  // Tote bag with a printed flower.
  roundRect(ctx, { x: cx + 26, y: 210, w: 44, h: 52 }, 6, '#d8cfa8', '#a99f78', 2);
  ctx.strokeStyle = '#a99f78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx + 48, 212, 14, Math.PI, 0);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.fillStyle = '#c97c6a';
    ctx.beginPath();
    ctx.arc(cx + 48 + Math.cos(a) * 6, 238 + Math.sin(a) * 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8c35a';
  ctx.beginPath();
  ctx.arc(cx + 48, 238, 3, 0, Math.PI * 2);
  ctx.fill();
  hand(ctx, cx + 40, 236, skin, 8);
  // Neck, head, grey hair, the bun with a pin, glasses.
  ctx.fillStyle = skinShade;
  ctx.fillRect(cx - 7, 114, 14, 20);
  head(ctx, cx + 1, 96, skin, skinShade, 23, 27);
  ctx.fillStyle = '#b9b6b0';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 82, 25, 17, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 24, 80, 6, 12);
  ctx.fillRect(cx + 20, 80, 6, 10);
  ctx.beginPath();
  ctx.arc(cx - 8, 64, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8f8b84';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx - 8, 64, 6, 0.2, Math.PI * 1.6);
  ctx.stroke();
  ctx.strokeStyle = '#3d3a36';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 20, 58);
  ctx.lineTo(cx + 2, 66);
  ctx.stroke();
  hairShine(ctx, cx, 76, 18, 'rgba(255,255,255,0.3)');
  face(ctx, cx + 1, 98, 27, { hair: '#8f8b84', shade: skinShade, mouth: 'smile', glasses: true });
  finishFigure(ctx, cx);
}

/** The student: hoodie, backpack straps, headphones round the neck. */
export function paintNoor(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  const skin = '#b88461';
  const skinShade = '#996a4a';
  // Jeans with seams, white sneakers.
  roundRect(ctx, { x: cx - 24, y: 214, w: 20, h: 114 }, 6, '#3b4560');
  roundRect(ctx, { x: cx + 4, y: 214, w: 20, h: 114 }, 6, '#434d6a');
  ctx.fillStyle = 'rgba(200,170,110,0.35)';
  ctx.fillRect(cx - 8, 226, 1.5, 96);
  ctx.fillRect(cx + 20, 226, 1.5, 96);
  shoes(ctx, cx, '#e9e4da', '#bdb6a8', 26);
  ctx.fillStyle = '#2c6f62';
  ctx.fillRect(cx - 22, 324, 12, 3);
  ctx.fillRect(cx + 8, 324, 12, 3);
  // Backpack behind.
  roundRect(ctx, { x: cx - 46, y: 110, w: 30, h: 90 }, 10, '#2c6f62');
  // Hoodie: the hood bunched behind the neck, body, pocket, strings.
  roundRect(ctx, { x: cx - 26, y: 86, w: 52, h: 26 }, 12, '#c98a36');
  roundRect(ctx, { x: cx - 36, y: 100, w: 72, h: 124 }, 18, '#e0a04a');
  roundRect(ctx, { x: cx - 36, y: 100, w: 22, h: 124 }, 16, '#c98a36');
  roundRect(ctx, { x: cx - 22, y: 172, w: 44, h: 30 }, 8, '#d0913f');
  ctx.strokeStyle = 'rgba(110,70,20,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 22, 172, 44, 30);
  roundRect(ctx, { x: cx - 36, y: 212, w: 72, h: 12 }, 6, '#c98a36');
  ctx.strokeStyle = '#f1e6d0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 6, 110);
  ctx.lineTo(cx - 7, 140);
  ctx.moveTo(cx + 6, 110);
  ctx.lineTo(cx + 7, 136);
  ctx.stroke();
  // Backpack straps with buckles.
  ctx.fillStyle = '#2c6f62';
  ctx.fillRect(cx - 20, 104, 7, 90);
  ctx.fillRect(cx + 13, 104, 7, 90);
  ctx.fillStyle = '#1d4a41';
  ctx.fillRect(cx - 21, 150, 9, 6);
  ctx.fillRect(cx + 12, 150, 9, 6);
  roundRect(ctx, { x: cx - 48, y: 110, w: 18, h: 100 }, 9, '#c98a36');
  roundRect(ctx, { x: cx + 30, y: 110, w: 18, h: 96 }, 9, '#e0a04a');
  roundRect(ctx, { x: cx - 48, y: 198, w: 18, h: 10 }, 4, '#b57a2e');
  roundRect(ctx, { x: cx + 30, y: 194, w: 18, h: 10 }, 4, '#c98a36');
  hand(ctx, cx - 39, 214, skinShade, 8);
  hand(ctx, cx + 39, 210, skin, 8);
  ctx.fillStyle = skinShade;
  ctx.fillRect(cx - 7, 82, 14, 22);
  // Headphones round the neck: band and two cups.
  ctx.strokeStyle = '#1b1f27';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, 98, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  for (const side of [-1, 1]) roundRect(ctx, { x: cx + side * 16 - 6, y: 96, w: 12, h: 14 }, 5, '#2b313b');
  head(ctx, cx + 1, 60, skin, skinShade, 23, 28);
  // Dark hair, tied back.
  ctx.fillStyle = '#1e1714';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 46, 26, 19, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 26, 44, 8, 26);
  ctx.beginPath();
  ctx.ellipse(cx - 24, 42, 7, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  hairShine(ctx, cx, 40, 18, 'rgba(255,255,255,0.16)');
  face(ctx, cx + 2, 62, 28, { hair: '#1e1714', shade: skinShade, mouth: 'calm', tired: true });
  finishFigure(ctx, cx);
}

/** Ray: soaked yellow rain jacket, cap, van keys, on hour 19 of his shift. */
export function paintRay(ctx: Ctx): void {
  const cx = PERSON_BOX.w / 2;
  const skin = '#8b6a4f';
  const skinShade = '#6f533c';
  // Work trousers with a knee patch, boots.
  roundRect(ctx, { x: cx - 26, y: 220, w: 22, h: 108 }, 6, '#2f3a2c');
  roundRect(ctx, { x: cx + 4, y: 220, w: 22, h: 108 }, 6, '#36412f');
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(cx - 24, 268, 18, 16);
  ctx.fillRect(cx + 6, 268, 18, 16);
  shoes(ctx, cx, '#1a1612', '#3a2f24');
  // Rain jacket: shell, shaded half, zip, reflective bands, wet sheen.
  roundRect(ctx, { x: cx - 42, y: 96, w: 84, h: 140 }, 18, '#e3b62f');
  roundRect(ctx, { x: cx - 42, y: 96, w: 28, h: 140 }, 16, '#c99c22');
  ctx.fillStyle = '#7d6414';
  ctx.fillRect(cx - 1, 104, 2, 130);
  ctx.fillStyle = '#b9bbbd';
  ctx.fillRect(cx - 42, 170, 84, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(cx - 42, 171, 84, 2);
  roundRect(ctx, { x: cx - 54, y: 104, w: 22, h: 116 }, 11, '#c99c22');
  roundRect(ctx, { x: cx + 32, y: 104, w: 22, h: 112 }, 11, '#e3b62f');
  ctx.fillStyle = '#b9bbbd';
  ctx.fillRect(cx - 54, 180, 22, 6);
  ctx.fillRect(cx + 32, 176, 22, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 26, 110);
  ctx.quadraticCurveTo(cx + 34, 150, cx + 28, 200);
  ctx.stroke();
  // Hood bunched at the neck.
  roundRect(ctx, { x: cx - 24, y: 86, w: 48, h: 20 }, 10, '#c99c22');
  // Name patch.
  roundRect(ctx, { x: cx + 6, y: 120, w: 28, h: 14 }, 3, hex(COLORS.paper));
  text(ctx, 'RAY', cx + 20, 127, `700 9px ${FONT_UI}`, hex(COLORS.text));
  hand(ctx, cx - 43, 224, skinShade, 9);
  hand(ctx, cx + 43, 220, skin, 9);
  // Van keys on a ring, a fob hanging down.
  ctx.strokeStyle = '#c8cdd0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + 46, 230, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b8a14a';
  ctx.fillRect(cx + 44, 234, 4, 14);
  roundRect(ctx, { x: cx + 49, y: 232, w: 10, h: 16 }, 3, '#20262d');
  ctx.fillStyle = '#d24b3c';
  ctx.fillRect(cx + 52, 236, 4, 3);
  ctx.fillStyle = skinShade;
  ctx.fillRect(cx - 7, 78, 14, 22);
  head(ctx, cx + 1, 58, skin, skinShade, 24, 28);
  // Stubble along the jaw.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx + 1, 58, 24, 28, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(40,28,20,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 82, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  face(ctx, cx + 2, 60, 28, { hair: '#1c1612', shade: skinShade, mouth: 'tense', tired: true, raised: true });
  // Cap with a peak and a logo button.
  ctx.fillStyle = '#2a3b5c';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 42, 27, 16, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, { x: cx - 4, y: 38, w: 40, h: 8 }, 4, '#22304a');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(cx - 2, 38, 34, 2);
  ctx.fillStyle = '#e3b62f';
  ctx.beginPath();
  ctx.arc(cx + 2, 32, 4, 0, Math.PI * 2);
  ctx.fill();
  raindrops(ctx, [[cx - 26, 110], [cx - 6, 120], [cx + 20, 150], [cx - 20, 200], [cx + 30, 190], [cx - 34, 150], [cx + 10, 212], [cx + 18, 40]]);
  finishFigure(ctx, cx);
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
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(4, 7, 32, 1.5);
  roundRect(ctx, { x: 4, y: 10, w: 32, h: 12 }, 2, '#e08a3a');
  text(ctx, 'CAT', 20, 16, `700 8px ${FONT_UI}`, '#fff');
  litItem(ctx, MORE_ITEM_BOX.catfood.w, MORE_ITEM_BOX.catfood.h);
}

export function paintOranges(ctx: Ctx): void {
  for (const x of [14, 34]) {
    const g = ctx.createRadialGradient(x + 4, 13, 2, x, 17, 13);
    g.addColorStop(0, '#ffb35a');
    g.addColorStop(0.6, '#ef8a24');
    g.addColorStop(1, '#b9600f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, 17, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8a3a';
    ctx.fillRect(x - 2, 3, 4, 5);
    ctx.beginPath();
    ctx.ellipse(x + 5, 5, 5, 2.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintNewspaper(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 2, w: 46, h: 18 }, 2, '#ece6d6', '#b9b2a0', 1.5);
  ctx.fillStyle = '#3d3a33';
  ctx.fillRect(6, 4, 24, 3);
  ctx.fillStyle = '#6b6658';
  for (let y = 10; y < 18; y += 3) ctx.fillRect(6, y, 22, 1.2);
  ctx.fillStyle = '#a9a291';
  ctx.fillRect(31, 9, 13, 9);
  litItem(ctx, MORE_ITEM_BOX.newspaper.w, MORE_ITEM_BOX.newspaper.h);
}

export function paintNoodles(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 42, h: 32 }, 6, '#d8402f', '#a52b1e', 2);
  roundRect(ctx, { x: 6, y: 12, w: 34, h: 12 }, 3, '#ffe3a8');
  text(ctx, 'HOT!', 23, 18, `700 9px ${FONT_UI}`, '#a52b1e');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(6, 8, 30, 2);
  litItem(ctx, MORE_ITEM_BOX.noodles.w, MORE_ITEM_BOX.noodles.h);
}

export function paintEnergy(ctx: Ctx): void {
  roundRect(ctx, { x: 3, y: 2, w: 20, h: 50 }, 5, '#25b6c8', '#16808d', 2);
  roundRect(ctx, { x: 3, y: 18, w: 20, h: 14 }, 2, '#111');
  text(ctx, 'ZAP', 13, 25, `700 7px ${FONT_UI}`, '#f5e04a');
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(6, 5, 2, 42);
  litItem(ctx, MORE_ITEM_BOX.energy.w, MORE_ITEM_BOX.energy.h);
}

export function paintBandages(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 4, w: 40, h: 24 }, 3, hex(COLORS.paper), '#b9b2a0', 1.5);
  ctx.fillStyle = hex(COLORS.green);
  ctx.fillRect(18, 8, 8, 16);
  ctx.fillRect(14, 12, 16, 8);
  litItem(ctx, MORE_ITEM_BOX.bandages.w, MORE_ITEM_BOX.bandages.h);
}

export function paintFlashlight(ctx: Ctx): void {
  roundRect(ctx, { x: 2, y: 6, w: 34, h: 12 }, 5, '#2d3238');
  for (let x = 8; x < 30; x += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, 7, 1.5, 10);
  }
  roundRect(ctx, { x: 32, y: 3, w: 16, h: 18 }, 4, '#4a525a');
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(4, 7, 28, 2);
  ctx.fillStyle = '#f6e7a6';
  ctx.fillRect(46, 6, 2, 12);
  litItem(ctx, MORE_ITEM_BOX.flashlight.w, MORE_ITEM_BOX.flashlight.h);
}

export function paintWater(ctx: Ctx): void {
  roundRect(ctx, { x: 3, y: 10, w: 18, h: 48 }, 6, 'rgba(180, 220, 240, 0.9)', '#7aa6c2', 1.5);
  roundRect(ctx, { x: 7, y: 2, w: 10, h: 10 }, 2, '#2c6fae');
  ctx.fillStyle = '#5c8fb8';
  ctx.fillRect(3, 26, 18, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(6, 14, 2, 10);
  ctx.fillRect(6, 38, 2, 16);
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

/** Ray's delivery van, seen through the window under the street light, in the rain. */
export function paintVan(ctx: Ctx): void {
  roundRect(ctx, { x: 6, y: 14, w: 150, h: 64 }, 8, '#d9dcd6');
  roundRect(ctx, { x: 120, y: 30, w: 62, h: 48 }, 10, '#c9ccc4');
  roundRect(ctx, { x: 136, y: 36, w: 36, h: 20 }, 4, '#1c2a3a');
  ctx.fillStyle = 'rgba(160,190,220,0.35)';
  ctx.beginPath();
  ctx.moveTo(140, 38);
  ctx.lineTo(150, 38);
  ctx.lineTo(142, 54);
  ctx.lineTo(138, 54);
  ctx.fill();
  ctx.fillStyle = '#e3b62f';
  ctx.fillRect(6, 44, 150, 10);
  text(ctx, 'RAPID PARCEL', 70, 32, `700 13px ${FONT_UI}`, '#2a3b5c');
  // Panel lines and a door handle.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(84, 16, 1.5, 60);
  ctx.fillRect(120, 30, 1.5, 46);
  ctx.fillRect(126, 60, 10, 3);
  // Night: the street light from above, the cold dark below.
  shadeOver(ctx, { x: 0, y: 0, w: VAN_BOX.w, h: VAN_BOX.h }, 0.12, 0.5, 0.18, 'left');
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(20,35,60,0.3)';
  ctx.fillRect(0, 0, VAN_BOX.w, VAN_BOX.h);
  ctx.restore();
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
  // Headlight and its glow in the rain.
  glow(ctx, 181, 64, 14, '#fff1b8', 0.6);
  ctx.fillStyle = '#fff1b8';
  ctx.fillRect(178, 60, 6, 8);
}
