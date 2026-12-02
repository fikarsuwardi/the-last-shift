import { COLORS, FONT_DISPLAY, STORE_NAME, TITLE_STAGE } from '../config';
import type { Rect } from '../store/layout';
import { fillRect, glow, hGradient, roundRect, seeded, speckle, text, vGradient, withAlpha, type Ctx } from './paint';

/**
 * Placeholder art for the title screen: Evergreen 24 from across the rainy street at night, the
 * only lit shop on the block. The store sits low and centered, so the title text has a calm sky
 * and a portrait crop still shows the door. A traffic light blinks amber at the crossing on the
 * left (the corner where it happened); the street lamp stands on the right. No words except the
 * store's name, which is the same in every language.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
const { width: W, height: H } = TITLE_STAGE;

export const TITLE_GROUND_Y = 690;
const GY = TITLE_GROUND_Y;
/** The curb: pavement above it, the road below. */
const CURB_Y = GY + 40;

const STORE: Rect = { x: 470, y: 380, w: 660, h: GY - 380 };
const WINDOWS: Rect[] = [
  { x: STORE.x + 24, y: STORE.y + 34, w: 250, h: STORE.h - 34 },
  { x: STORE.x + 386, y: STORE.y + 34, w: 250, h: STORE.h - 34 },
];
const DOOR: Rect = { x: STORE.x + 290, y: STORE.y + 60, w: 80, h: STORE.h - 60 };
const LAMP_X = 1305;
const SIGNAL_X = 300;

export function paintTitle(ctx: Ctx): void {
  paintSky(ctx);
  paintCity(ctx);
  paintBuilding(ctx);
  paintInterior(ctx);
  paintFront(ctx);
  paintStreet(ctx);
  paintSignal(ctx);
  paintLamp(ctx);
  paintAir(ctx);
}

function paintSky(ctx: Ctx): void {
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, vGradient(ctx, 0, GY, [[0, '#060b15'], [0.55, hex(COLORS.night)], [1, '#1a2740']]));
  // Low rain clouds, lit faintly from below by the city.
  const rand = seeded(19);
  for (let i = 0; i < 9; i++) glow(ctx, rand() * W, 60 + rand() * 180, 260 + rand() * 200, '#25324a', 0.35, 0.35);
  glow(ctx, W / 2, GY - 120, 900, '#3a4560', 0.3, 0.35);
}

/** Two rows of buildings: far ones lost in the rain, near ones darker, a few windows awake. */
function paintCity(ctx: Ctx): void {
  const row = (seed: number, minTop: number, spread: number, body: string, lit: number, haze: number): void => {
    const rand = seeded(seed);
    let x = -30;
    while (x < W) {
      const w = 80 + rand() * 130;
      const top = minTop + rand() * spread;
      const b: Rect = { x, y: top, w: w - 6, h: GY - top };
      fillRect(ctx, b, body);
      fillRect(ctx, { x, y: top, w: w - 6, h: 2 }, 'rgba(140,160,200,0.12)');
      // A water tank or an aerial with a red light.
      const r = rand();
      if (r < 0.3) {
        roundRect(ctx, { x: x + w * 0.3, y: top - 22, w: 26, h: 18 }, 4, body);
        fillRect(ctx, { x: x + w * 0.3 + 3, y: top - 6, w: 3, h: 6 }, body);
        fillRect(ctx, { x: x + w * 0.3 + 20, y: top - 6, w: 3, h: 6 }, body);
      } else if (r < 0.5) {
        fillRect(ctx, { x: x + w * 0.6, y: top - 40, w: 2, h: 40 }, body);
        glow(ctx, x + w * 0.6 + 1, top - 40, 8, '#ff5a4a', 0.7);
      }
      for (let wy = top + 18; wy < GY - 50; wy += 34) {
        for (let wx = x + 10; wx < x + w - 22; wx += 24) {
          const c = rand();
          if (c < lit) fillRect(ctx, { x: wx, y: wy, w: 11, h: 15 }, 'rgba(255,226,150,0.55)');
          else if (c < lit * 1.3) fillRect(ctx, { x: wx, y: wy, w: 11, h: 15 }, 'rgba(140,190,255,0.35)');
          else fillRect(ctx, { x: wx, y: wy, w: 11, h: 15 }, 'rgba(0,0,0,0.12)');
        }
      }
      x += w;
    }
    fillRect(ctx, { x: 0, y: minTop - 60, w: W, h: GY - minTop + 60 }, vGradient(ctx, minTop - 60, GY, [[0, withAlpha('#2a3854', 0)], [1, withAlpha('#2a3854', haze)]]));
  };
  row(5, 120, 160, '#111c2e', 0.05, 0.5);
  row(3, 200, 200, '#0a1322', 0.07, 0.35);
}

/** The store's building: a dark upper floor, the sign, the shop front. */
function paintBuilding(ctx: Ctx): void {
  const s = STORE;
  // Upper floor, brick in the dark, one window lit by a television.
  const upper: Rect = { x: s.x - 30, y: 232, w: s.w + 60, h: s.y - 232 };
  fillRect(ctx, upper, vGradient(ctx, upper.y, upper.y + upper.h, [[0, '#141b24'], [1, '#1b232c']]));
  for (let y = upper.y + 10; y < upper.y + upper.h; y += 12) fillRect(ctx, { x: upper.x, y, w: upper.w, h: 1 }, 'rgba(0,0,0,0.25)');
  roundRect(ctx, { x: upper.x - 8, y: upper.y - 10, w: upper.w + 16, h: 12 }, 2, '#232c36');
  fillRect(ctx, { x: upper.x - 8, y: upper.y - 10, w: upper.w + 16, h: 2 }, 'rgba(150,170,200,0.15)');
  [0, 1, 2, 3].forEach((i) => {
    const wr: Rect = { x: upper.x + 60 + i * 170, y: upper.y + 28, w: 90, h: 70 };
    fillRect(ctx, { x: wr.x - 4, y: wr.y + wr.h, w: wr.w + 8, h: 6 }, '#29323d');
    if (i === 2) {
      fillRect(ctx, wr, vGradient(ctx, wr.y, wr.y + wr.h, [[0, '#2c4f78'], [1, '#1a3048']]));
      glow(ctx, wr.x + wr.w / 2, wr.y + wr.h / 2, 60, '#6fa8e0', 0.25, 0.8);
      fillRect(ctx, { x: wr.x, y: wr.y, w: 28, h: wr.h }, 'rgba(10,15,25,0.7)');
    } else {
      fillRect(ctx, wr, '#0b1119');
      fillRect(ctx, { x: wr.x + 6, y: wr.y + 4, w: 20, h: wr.h - 8 }, 'rgba(120,140,170,0.07)');
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2b3440';
    ctx.strokeRect(wr.x, wr.y, wr.w, wr.h);
    fillRect(ctx, { x: wr.x + wr.w / 2 - 1, y: wr.y, w: 2, h: wr.h }, '#2b3440');
  });
  // The shop front's body and the light it throws on the wall around it.
  glow(ctx, s.x + s.w / 2, s.y + 170, 560, hex(COLORS.interior), 0.2, 0.6);
  fillRect(ctx, s, '#18242a');
}

function paintInterior(ctx: Ctx): void {
  const interior = hex(COLORS.interior);
  ctx.save();
  ctx.beginPath();
  for (const r of [...WINDOWS, DOOR]) ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  const inside: Rect = { x: STORE.x, y: STORE.y, w: STORE.w, h: STORE.h };
  // Back wall under fluorescent light, a green stripe, the floor.
  fillRect(ctx, inside, vGradient(ctx, inside.y, GY, [[0, '#fff6d8'], [0.55, '#f3e2a8'], [1, '#d9c690']]));
  fillRect(ctx, { x: inside.x, y: STORE.y + 58, w: inside.w, h: 8 }, '#2f8f6c');
  fillRect(ctx, { x: inside.x, y: GY - 34, w: inside.w, h: 34 }, vGradient(ctx, GY - 34, GY, [[0, '#cdbd8e'], [1, '#b3a273']]));
  for (const win of WINDOWS) {
    for (const tx of [win.x + 60, win.x + 190]) {
      glow(ctx, tx, win.y + 12, 90, '#ffffff', 0.5, 0.35);
      roundRect(ctx, { x: tx - 46, y: win.y + 8, w: 92, h: 6 }, 3, '#ffffff');
    }
  }
  // Left window: two aisles of shelves, products in rows.
  const rand = seeded(11);
  const products = ['#d9903e', '#4f84ad', '#8462a8', '#cfb54e', '#3f9c7e', '#bf6d43', '#c94a3f'];
  const left = WINDOWS[0];
  for (const sx of [left.x + 22, left.x + 132]) {
    const shelf: Rect = { x: sx, y: left.y + 86, w: 96, h: GY - left.y - 86 };
    roundRect(ctx, shelf, 3, '#9aa3a8');
    fillRect(ctx, { x: shelf.x + 4, y: shelf.y + 4, w: shelf.w - 8, h: shelf.h - 8 }, '#d8d6cc');
    for (let r = 0; r < 4; r++) {
      const by = shelf.y + 34 + r * 40;
      for (let px = shelf.x + 8; px < shelf.x + shelf.w - 12; px += 10) {
        const ph = 14 + rand() * 12;
        fillRect(ctx, { x: px, y: by - ph, w: 8, h: ph }, products[Math.floor(rand() * products.length)]);
      }
      fillRect(ctx, { x: shelf.x + 2, y: by, w: shelf.w - 4, h: 4 }, '#6d767c');
    }
  }
  // Right window: the cold fridge glow at the back, the counter, and Sam behind it.
  const right = WINDOWS[1];
  glow(ctx, right.x + 20, right.y + 140, 110, '#d8f2ff', 0.5, 1.2);
  // Back shelf behind the counter.
  const back: Rect = { x: right.x + 120, y: right.y + 66, w: 116, h: 70 };
  roundRect(ctx, back, 3, '#7a5236');
  for (const by of [back.y + 30, back.y + 64]) {
    for (let px = back.x + 6; px < back.x + back.w - 10; px += 11) {
      const ph = 12 + rand() * 12;
      fillRect(ctx, { x: px, y: by - ph, w: 9, h: ph }, products[Math.floor(rand() * products.length)]);
    }
    fillRect(ctx, { x: back.x + 2, y: by, w: back.w - 4, h: 4 }, '#5a3b26');
  }
  const counter: Rect = { x: right.x + 20, y: GY - 96, w: 220, h: 96 };
  // Sam: green shirt, dark hair, looking out at the street (clear of the window's middle bar).
  const samX = right.x + 62;
  roundRect(ctx, { x: samX - 30, y: counter.y - 92, w: 60, h: 110 }, 20, '#2b6e57');
  fillRect(ctx, { x: samX - 7, y: counter.y - 104, w: 14, h: 16 }, '#b88461');
  ctx.fillStyle = '#c99872';
  ctx.beginPath();
  ctx.ellipse(samX, counter.y - 122, 19, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#231c18';
  ctx.beginPath();
  ctx.ellipse(samX, counter.y - 134, 21, 15, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(samX - 20, counter.y - 136, 6, 16);
  fillRect(ctx, { x: samX - 8, y: counter.y - 124, w: 4, h: 3 }, '#1f1a17');
  fillRect(ctx, { x: samX + 4, y: counter.y - 124, w: 4, h: 3 }, '#1f1a17');
  // Counter with the register's green screen.
  fillRect(ctx, counter, vGradient(ctx, counter.y, GY, [[0, '#9c6a46'], [1, '#6e4a30']]));
  fillRect(ctx, { x: counter.x - 6, y: counter.y - 8, w: counter.w + 12, h: 10 }, '#b9855c');
  fillRect(ctx, { x: counter.x, y: counter.y + 6, w: counter.w, h: 6 }, '#1f7a5c');
  roundRect(ctx, { x: counter.x + 150, y: counter.y - 34, w: 44, h: 26 }, 3, '#2a2f36');
  fillRect(ctx, { x: counter.x + 156, y: counter.y - 30, w: 32, h: 12 }, '#7fe0b4');
  // Door: the aisle straight through to the back.
  fillRect(ctx, { x: DOOR.x, y: DOOR.y, w: DOOR.w, h: DOOR.h }, vGradient(ctx, DOOR.y, GY, [[0, 'rgba(255,250,230,0.5)'], [1, 'rgba(220,200,150,0.3)']]));
  // Seen through wet glass: a little rain haze and a cold reflection of the street.
  fillRect(ctx, inside, vGradient(ctx, inside.y, GY, [[0, 'rgba(60,90,130,0.12)'], [1, 'rgba(60,90,130,0.04)']]));
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (const sx of [STORE.x + 80, STORE.x + 300, STORE.x + 470]) {
    ctx.beginPath();
    ctx.moveTo(sx, STORE.y);
    ctx.lineTo(sx + 60, STORE.y);
    ctx.lineTo(sx - 40, GY);
    ctx.lineTo(sx - 100, GY);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  speckle(ctx, inside, 23, 260, 'rgba(220,235,255,0.35)', 2);
  ctx.restore();
  glow(ctx, STORE.x + STORE.w / 2, STORE.y + 200, 340, interior, 0.12, 0.7);
}

function paintFront(ctx: Ctx): void {
  const s = STORE;
  const frame = '#1c2826';
  for (const r of [...WINDOWS, DOOR]) {
    ctx.lineWidth = 8;
    ctx.strokeStyle = frame;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,240,200,0.25)';
    ctx.strokeRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
  }
  for (const win of WINDOWS) fillRect(ctx, { x: win.x + win.w / 2 - 3, y: win.y, w: 6, h: win.h }, frame);
  // Door: push bar and the round "open" sticker (a shape, no words).
  roundRect(ctx, { x: DOOR.x + 10, y: DOOR.y + 120, w: DOOR.w - 20, h: 8 }, 3, '#c9cfd3');
  ctx.beginPath();
  ctx.arc(DOOR.x + DOOR.w / 2, DOOR.y + 50, 16, 0, Math.PI * 2);
  ctx.fillStyle = hex(COLORS.green);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(247,244,236,0.7)';
  ctx.stroke();
  // Sign: a lit box with its own glow on the brick.
  const sign: Rect = { x: s.x - 14, y: s.y - 70, w: s.w + 28, h: 76 };
  glow(ctx, sign.x + sign.w / 2, sign.y + sign.h / 2, 420, '#2f9c77', 0.32, 0.4);
  roundRect(ctx, sign, 6, vGradient(ctx, sign.y, sign.y + sign.h, [[0, '#2aa07a'], [0.5, '#1f7a5c'], [1, '#17614a']]), '#0f4a37', 3);
  roundRect(ctx, { x: sign.x + 8, y: sign.y + 8, w: sign.w - 16, h: sign.h - 16 }, 4, undefined, 'rgba(247,244,236,0.22)', 1.5);
  glow(ctx, sign.x + sign.w / 2, sign.y + sign.h / 2 + 2, 200, '#ffffff', 0.12, 0.25);
  text(ctx, STORE_NAME, sign.x + sign.w / 2, sign.y + sign.h / 2 + 4, `400 52px ${FONT_DISPLAY}`, hex(COLORS.paper));
  // A short awning under the sign, dripping.
  fillRect(ctx, { x: s.x - 6, y: s.y + 6, w: s.w + 12, h: 14 }, vGradient(ctx, s.y + 6, s.y + 20, [[0, '#1d3a32'], [1, '#0f211c']]));
  for (let x = s.x + 10; x < s.x + s.w; x += 46) fillRect(ctx, { x, y: s.y + 20, w: 2, h: 8 + ((x * 7) % 11) }, 'rgba(180,210,240,0.45)');
  // Base plinth.
  fillRect(ctx, { x: s.x - 10, y: GY - 6, w: s.w + 20, h: 6 }, '#2a3236');
}

function paintStreet(ctx: Ctx): void {
  const interior = hex(COLORS.interior);
  // Pavement: wet slabs.
  fillRect(ctx, { x: 0, y: GY, w: W, h: CURB_Y - GY }, vGradient(ctx, GY, CURB_Y, [[0, '#1e2836'], [1, '#18212e']]));
  for (let x = 0; x < W; x += 90) fillRect(ctx, { x, y: GY, w: 2, h: CURB_Y - GY }, 'rgba(0,0,0,0.25)');
  // Curb with a lit edge.
  fillRect(ctx, { x: 0, y: CURB_Y, w: W, h: 8 }, '#2a3442');
  fillRect(ctx, { x: 0, y: CURB_Y, w: W, h: 2 }, 'rgba(180,200,230,0.2)');
  // Road: dark, wet, a sheen toward us.
  fillRect(ctx, { x: 0, y: CURB_Y + 8, w: W, h: H - CURB_Y - 8 }, vGradient(ctx, CURB_Y + 8, H, [[0, '#111a28'], [0.5, '#0d1520'], [1, '#080d16']]));
  speckle(ctx, { x: 0, y: CURB_Y + 8, w: W, h: H - CURB_Y - 8 }, 31, 900, 'rgba(150,170,200,0.06)', 2);
  // The crossing by the traffic light: stripes getting wider toward us.
  for (let i = 0; i < 5; i++) {
    const y0 = CURB_Y + 18 + i * (14 + i * 6);
    const h = 8 + i * 4;
    const spread = 1 + i * 0.12;
    ctx.fillStyle = `rgba(230,235,240,${0.16 + i * 0.02})`;
    ctx.beginPath();
    ctx.moveTo(SIGNAL_X - 110 * spread, y0);
    ctx.lineTo(SIGNAL_X + 110 * spread, y0);
    ctx.lineTo(SIGNAL_X + 116 * spread, y0 + h);
    ctx.lineTo(SIGNAL_X - 116 * spread, y0 + h);
    ctx.fill();
  }
  // Centre line.
  for (let x = 20; x < W; x += 130) fillRect(ctx, { x, y: H - 62, w: 74, h: 10 }, 'rgba(240,220,150,0.16)');
  // Light from the shop on the pavement, and its long reflections on the wet road.
  glow(ctx, STORE.x + STORE.w / 2, GY + 8, 420, interior, 0.35, 0.12);
  for (const r of [...WINDOWS, DOOR]) {
    const cx = r.x + r.w / 2;
    glow(ctx, cx, CURB_Y + 10, r.w * 0.55, interior, 0.32, 2.4);
    glow(ctx, cx, CURB_Y + 40, r.w * 0.22, '#fff6d8', 0.2, 4);
  }
  glow(ctx, STORE.x + STORE.w / 2, CURB_Y + 20, 300, '#2f9c77', 0.16, 0.9);
  // Puddles catching the light.
  for (const [px, py, pw] of [[640, 790, 110], [1020, 820, 150], [420, 860, 120]]) {
    glow(ctx, px, py, pw, '#e9d9a4', 0.12, 0.12);
    ctx.strokeStyle = 'rgba(200,215,235,0.07)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, py, pw * 0.7, pw * 0.08, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintSignal(ctx: Ctx): void {
  const x = SIGNAL_X;
  const top = 470;
  fillRect(ctx, { x: x - 4, y: top, w: 8, h: CURB_Y - top }, hGradient(ctx, x - 4, x + 4, [[0, '#2a3340'], [1, '#0d131b']]));
  roundRect(ctx, { x: x - 14, y: top - 84, w: 28, h: 84 }, 6, '#0b1017', '#1d2530', 2);
  for (const [dy, on] of [[-70, false], [-44, true], [-18, false]] as const) {
    ctx.beginPath();
    ctx.arc(x, top + dy, 8, 0, Math.PI * 2);
    ctx.fillStyle = on ? '#f5b941' : '#1c242f';
    ctx.fill();
    if (on) {
      glow(ctx, x, top + dy, 70, '#f5b941', 0.4);
      glow(ctx, x, top + dy, 22, '#fff1c8', 0.7);
    }
  }
  // Its amber smear on the road and the crossing.
  glow(ctx, x, CURB_Y + 60, 40, '#f5b941', 0.3, 3);
}

function paintLamp(ctx: Ctx): void {
  const interior = hex(COLORS.interior);
  const head = { x: LAMP_X - 44, y: 306 };
  fillRect(ctx, { x: LAMP_X - 5, y: 300, w: 10, h: CURB_Y - 300 }, hGradient(ctx, LAMP_X - 5, LAMP_X + 5, [[0, '#283140'], [1, '#070c14']]));
  fillRect(ctx, { x: LAMP_X - 8, y: CURB_Y - 40, w: 16, h: 40 }, '#0c121b');
  ctx.strokeStyle = '#0c121b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(LAMP_X, 304);
  ctx.quadraticCurveTo(LAMP_X - 4, 290, head.x + 10, 296);
  ctx.stroke();
  roundRect(ctx, { x: head.x - 22, y: head.y - 12, w: 44, h: 14 }, 6, '#0c121b');
  // The cone of light in the rain, and the pool it leaves.
  ctx.fillStyle = vGradient(ctx, head.y, CURB_Y, [[0, 'rgba(255,226,150,0.16)'], [1, 'rgba(255,226,150,0.03)']]);
  ctx.beginPath();
  ctx.moveTo(head.x - 16, head.y);
  ctx.lineTo(head.x + 16, head.y);
  ctx.lineTo(head.x + 150, CURB_Y);
  ctx.lineTo(head.x - 150, CURB_Y);
  ctx.closePath();
  ctx.fill();
  glow(ctx, head.x, head.y + 4, 220, interior, 0.32);
  glow(ctx, head.x, head.y + 2, 30, '#fffbe8', 0.9, 0.6);
  glow(ctx, head.x, GY + 18, 190, interior, 0.3, 0.16);
  glow(ctx, head.x, CURB_Y + 30, 50, interior, 0.25, 3.2);
}

/** Rain haze low over the street, and the edges of the picture in shadow. */
function paintAir(ctx: Ctx): void {
  fillRect(ctx, { x: 0, y: GY - 120, w: W, h: 200 }, vGradient(ctx, GY - 120, GY + 80, [[0, 'rgba(70,100,135,0)'], [0.6, 'rgba(70,100,135,0.12)'], [1, 'rgba(70,100,135,0)']]));
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, 'rgba(58,90,120,0.06)');
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, hGradient(ctx, 0, W, [[0, 'rgba(4,7,14,0.45)'], [0.22, 'rgba(4,7,14,0)'], [0.78, 'rgba(4,7,14,0)'], [1, 'rgba(4,7,14,0.45)']]));
  fillRect(ctx, { x: 0, y: H - 120, w: W, h: 120 }, vGradient(ctx, H - 120, H, [[0, 'rgba(4,7,14,0)'], [1, 'rgba(4,7,14,0.5)']]));
}
