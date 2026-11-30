import { COLORS, FONT_DISPLAY, FONT_UI, STAGE, STORE_NAME } from '../config';
import { DETAIL, FLOOR_Y, LAYOUT, WALL_TOP, type Rect } from '../store/layout';
import { fillRect, fitText, glow, hGradient, roundRect, seeded, text, vGradient, withAlpha, type Ctx, type Words } from './paint';

/**
 * Placeholder art for the store interior, painted into the `store` texture. Everything is
 * placed from src/store/layout.ts so hotspots line up. Real art can replace the texture later.
 * The signs are in the player's language: the texture is painted again when it changes.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
const C = {
  interior: hex(COLORS.interior),
  green: hex(COLORS.green),
  night: hex(COLORS.night),
  rain: hex(COLORS.rain),
  wood: hex(COLORS.wood),
  danger: hex(COLORS.danger),
  paper: hex(COLORS.paper),
  text: hex(COLORS.text),
  frame: '#26332f',
  metal: '#8e979e',
  metalDark: '#5d666d',
};

const HALLWAY_X = 1760;

/** The words on the signs, for the painting in progress (set by paintStore). */
let words: Words = (key) => key;

export function paintStore(ctx: Ctx, signWords: Words): void {
  words = signWords;
  paintWall(ctx);
  paintCeiling(ctx);
  paintFloor(ctx);
  paintEntrance(ctx);
  paintShelves(ctx);
  paintFridge(ctx);
  paintCounterWall(ctx);
  paintHallway(ctx);
  paintCctv(ctx);
  paintCounter(ctx);
}

function paintWall(ctx: Ctx): void {
  fillRect(ctx, { x: 0, y: 0, w: STAGE.width, h: FLOOR_Y }, vGradient(ctx, WALL_TOP, FLOOR_Y, [[0, '#fff3c9'], [0.55, C.interior], [1, '#efd38c']]));
  // Brand stripe under the ceiling.
  fillRect(ctx, { x: 0, y: WALL_TOP, w: STAGE.width, h: 24 }, C.green);
  fillRect(ctx, { x: 0, y: WALL_TOP + 24, w: STAGE.width, h: 4 }, '#2f9c77');
  // Skirting board.
  fillRect(ctx, { x: 0, y: FLOOR_Y - 18, w: STAGE.width, h: 18 }, '#d8b56b');
  // The back hallway is a little darker: further from the lights.
  fillRect(ctx, { x: HALLWAY_X, y: WALL_TOP + 28, w: STAGE.width - HALLWAY_X, h: FLOOR_Y - WALL_TOP - 28 }, hGradient(ctx, HALLWAY_X, STAGE.width, [[0, 'rgba(60,40,10,0.10)'], [1, 'rgba(40,25,5,0.30)']]));
  fillRect(ctx, { x: HALLWAY_X - 6, y: WALL_TOP + 28, w: 6, h: FLOOR_Y - WALL_TOP - 28 }, 'rgba(90,60,20,0.25)');
}

function paintCeiling(ctx: Ctx): void {
  fillRect(ctx, { x: 0, y: 0, w: STAGE.width, h: WALL_TOP }, vGradient(ctx, 0, WALL_TOP, [[0, '#d9c07e'], [1, '#ecd590']]));
  for (const x of DETAIL.tubes) {
    glow(ctx, x, DETAIL.tubeY + 20, 260, '#fff8dc', 0.55, 0.55);
    roundRect(ctx, { x: x - 110, y: DETAIL.tubeY - 7, w: 220, h: 14 }, 7, '#fffdf2', '#e2d3a6', 2);
  }
}

function paintFloor(ctx: Ctx): void {
  const rows = 7;
  const rowH = (STAGE.height - FLOOR_Y) / rows;
  for (let r = 0; r < rows; r++) {
    const y = FLOOR_Y + r * rowH;
    const size = 70 + r * 12;
    for (let x = -((r * 37) % size), i = 0; x < STAGE.width; x += size, i++) {
      fillRect(ctx, { x, y, w: size, h: rowH }, (i + r) % 2 === 0 ? '#ece0c4' : '#e2d3b2');
    }
  }
  // Light falls off toward the front; the hallway floor is dimmer.
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: STAGE.width, h: STAGE.height - FLOOR_Y }, vGradient(ctx, FLOOR_Y, STAGE.height, [[0, 'rgba(255,240,190,0.0)'], [1, 'rgba(60,40,20,0.28)']]));
  fillRect(ctx, { x: HALLWAY_X, y: FLOOR_Y, w: STAGE.width - HALLWAY_X, h: STAGE.height - FLOOR_Y }, 'rgba(40,25,10,0.18)');
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: STAGE.width, h: 3 }, 'rgba(90,60,20,0.25)');
  // Door mat.
  roundRect(ctx, LAYOUT.doorMat, 6, '#1d4f3f');
  fitText(ctx, words('sign.welcome'), LAYOUT.doorMat.x + LAYOUT.doorMat.w / 2, LAYOUT.doorMat.y + LAYOUT.doorMat.h / 2, LAYOUT.doorMat.w - 20, 700, 16, FONT_UI, 'rgba(247,244,236,0.35)');
}

function paintOutside(ctx: Ctx, area: Rect): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(DETAIL.windowGlass.x, DETAIL.windowGlass.y, DETAIL.windowGlass.w, DETAIL.windowGlass.h);
  ctx.rect(DETAIL.doorGlass.x, DETAIL.doorGlass.y, DETAIL.doorGlass.w, DETAIL.doorGlass.h);
  ctx.clip();
  fillRect(ctx, area, vGradient(ctx, area.y, area.y + area.h, [[0, '#0a1322'], [0.55, C.night], [1, '#16253b']]));
  // Buildings across the street.
  const rand = seeded(7);
  let x = area.x - 10;
  while (x < area.x + area.w) {
    const w = 60 + rand() * 70;
    const top = area.y + 60 + rand() * 120;
    fillRect(ctx, { x, y: top, w: w - 6, h: 380 }, '#0c1727');
    for (let wy = top + 18; wy < area.y + 330; wy += 34) {
      for (let wx = x + 10; wx < x + w - 20; wx += 22) {
        if (rand() < 0.12) fillRect(ctx, { x: wx, y: wy, w: 10, h: 14 }, 'rgba(255,233,168,0.55)');
      }
    }
    x += w;
  }
  // Road, crossing stripes and the wet shine.
  const roadY = area.y + 350;
  fillRect(ctx, { x: area.x, y: roadY, w: area.w, h: area.h }, vGradient(ctx, roadY, area.y + area.h, [[0, '#1b2638'], [1, '#121b2a']]));
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = 'rgba(247,244,236,0.22)';
    ctx.beginPath();
    const sx = area.x + 10 + i * 52;
    ctx.moveTo(sx, roadY + 40);
    ctx.lineTo(sx + 30, roadY + 40);
    ctx.lineTo(sx + 44, roadY + 90);
    ctx.lineTo(sx + 10, roadY + 90);
    ctx.fill();
  }
  // Street lamp.
  fillRect(ctx, { x: 214, y: area.y + 40, w: 6, h: 330 }, '#0a121e');
  fillRect(ctx, { x: 196, y: area.y + 36, w: 44, h: 8 }, '#0a121e');
  glow(ctx, 218, area.y + 52, 150, C.interior, 0.38);
  glow(ctx, 218, roadY + 60, 110, C.interior, 0.18, 0.4);
  fillRect(ctx, { x: 211, y: roadY + 30, w: 14, h: 120 }, 'rgba(255,233,168,0.10)');
  // Traffic light (the amber lamp is animated by the scene).
  const t = DETAIL.trafficAmber;
  roundRect(ctx, { x: t.x - 11, y: t.y - 30, w: 22, h: 60 }, 5, '#05090f');
  fillRect(ctx, { x: t.x - 2, y: t.y + 30, w: 4, h: 90 }, '#05090f');
  for (const dy of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.arc(t.x, t.y + dy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1d2633';
    ctx.fill();
  }
  // A cold haze of rain.
  fillRect(ctx, area, 'rgba(58,90,120,0.16)');
  ctx.restore();
  // Glass sheen.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (const sx of [70, 180, 330]) {
    ctx.beginPath();
    ctx.moveTo(sx, area.y);
    ctx.lineTo(sx + 40, area.y);
    ctx.lineTo(sx - 60, area.y + area.h);
    ctx.lineTo(sx - 100, area.y + area.h);
    ctx.fill();
  }
  ctx.restore();
}

function paintEntrance(ctx: Ctx): void {
  const win = LAYOUT.window;
  const door = LAYOUT.door;
  paintOutside(ctx, { x: win.x, y: win.y, w: door.x + door.w - win.x, h: FLOOR_Y - win.y });
  // Window frame and mullion.
  ctx.lineWidth = 12;
  ctx.strokeStyle = C.frame;
  ctx.strokeRect(win.x + 6, win.y + 6, win.w - 12, win.h - 12);
  fillRect(ctx, { x: win.x + win.w / 2 - 4, y: win.y, w: 8, h: win.h }, C.frame);
  fillRect(ctx, { x: win.x - 8, y: win.y + win.h, w: win.w + 16, h: 14 }, '#c9a764');
  // Door frame, push bar, sticker, chime.
  ctx.lineWidth = 16;
  ctx.strokeStyle = C.frame;
  ctx.strokeRect(door.x + 8, door.y + 8, door.w - 16, door.h - 8);
  fillRect(ctx, { x: door.x + 18, y: door.y + 250, w: door.w - 36, h: 12 }, '#b8c0c6');
  fitText(ctx, words('sign.push'), door.x + door.w / 2, door.y + 280, door.w - 44, 700, 14, FONT_UI, 'rgba(247,244,236,0.55)');
  ctx.beginPath();
  ctx.arc(door.x + door.w / 2, door.y + 110, 32, 0, Math.PI * 2);
  ctx.fillStyle = C.green;
  ctx.fill();
  fitText(ctx, words('sign.open'), door.x + door.w / 2, door.y + 102, 52, 700, 13, FONT_UI, C.paper);
  fitText(ctx, words('sign.hours'), door.x + door.w / 2, door.y + 119, 52, 700, 11, FONT_UI, C.interior);
  fillRect(ctx, { x: door.x + door.w / 2 - 1, y: door.y - 26, w: 2, h: 18 }, '#7a6a3c');
  ctx.beginPath();
  ctx.moveTo(door.x + door.w / 2 - 12, door.y - 4);
  ctx.lineTo(door.x + door.w / 2 + 12, door.y - 4);
  ctx.lineTo(door.x + door.w / 2 + 7, door.y - 14);
  ctx.lineTo(door.x + door.w / 2 - 7, door.y - 14);
  ctx.closePath();
  ctx.fillStyle = '#c9a24a';
  ctx.fill();
}

const PRODUCT_COLORS = ['#e0a04a', '#5c8fb8', '#8c6bb1', '#d8c25a', '#4ea98a', '#c97b4f', '#7aa6c2', '#b5838d', '#e8d6a8'];

function paintShelfUnit(ctx: Ctx, r: Rect, seed: number, supplies: boolean): void {
  glow(ctx, r.x + r.w / 2, r.y + r.h, r.w * 0.7, '#5a3f1c', 0.35, 0.18);
  roundRect(ctx, r, 6, '#a3acb2', '#7c858c', 3);
  const rand = seeded(seed);
  const shelves = 4;
  const gap = (r.h - 30) / shelves;
  for (let s = 0; s < shelves; s++) {
    const y = r.y + 20 + s * gap;
    fillRect(ctx, { x: r.x + 8, y: y + gap - 14, w: r.w - 16, h: 10 }, '#6f787f');
    fillRect(ctx, { x: r.x + 8, y: y + gap - 6, w: r.w - 16, h: 6 }, '#f2efe6');
    if (supplies && s === 0) {
      // Three flashlights on hooks.
      for (let i = 0; i < 3; i++) {
        const fx = r.x + 40 + i * 52;
        fillRect(ctx, { x: fx + 8, y: y + 4, w: 3, h: 12 }, '#555');
        roundRect(ctx, { x: fx, y: y + 16, w: 20, h: gap - 40 }, 6, '#2d3238');
        roundRect(ctx, { x: fx - 2, y: y + 16, w: 24, h: 12 }, 4, '#4a525a');
      }
      continue;
    }
    if (supplies && s === 2) {
      // First aid corner.
      roundRect(ctx, { x: r.x + 20, y: y + 14, w: 64, h: gap - 32 }, 6, '#f7f4ec', '#c8c2b4');
      fillRect(ctx, { x: r.x + 46, y: y + 22, w: 12, h: gap - 48 }, C.green);
      fillRect(ctx, { x: r.x + 34, y: y + 14 + (gap - 32) / 2 - 6, w: 36, h: 12 }, C.green);
      roundRect(ctx, { x: r.x + 96, y: y + 24, w: 40, h: gap - 42 }, 4, '#e6dccb');
      roundRect(ctx, { x: r.x + 142, y: y + 24, w: 40, h: gap - 42 }, 4, '#d9e7ef');
      continue;
    }
    let x = r.x + 14;
    while (x < r.x + r.w - 24) {
      const w = 18 + rand() * 18;
      const h = gap * (0.45 + rand() * 0.35);
      roundRect(ctx, { x, y: y + gap - 14 - h, w, h }, 3, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)]);
      fillRect(ctx, { x: x + 3, y: y + gap - 14 - h + 6, w: w - 6, h: 4 }, 'rgba(255,255,255,0.35)');
      x += w + 4;
    }
  }
  // Hanging aisle sign.
  const label = words(supplies ? 'sign.supplies' : 'sign.snacks');
  fillRect(ctx, { x: r.x + r.w / 2 - 1, y: r.y - 70, w: 2, h: 40 }, '#6f787f');
  roundRect(ctx, { x: r.x + r.w / 2 - 70, y: r.y - 40, w: 140, h: 30 }, 6, C.green);
  fitText(ctx, label, r.x + r.w / 2, r.y - 25, 128, 700, 15, FONT_UI, C.paper);
}

function paintShelves(ctx: Ctx): void {
  paintShelfUnit(ctx, LAYOUT.shelfA, 11, false);
  paintShelfUnit(ctx, LAYOUT.shelfB, 23, true);
}

function paintFridge(ctx: Ctx): void {
  const f = LAYOUT.fridge;
  glow(ctx, f.x + f.w / 2, FLOOR_Y + 30, 220, '#bfe6f5', 0.35, 0.35);
  roundRect(ctx, f, 6, '#dfe5ea', '#9aa6ae', 3);
  roundRect(ctx, { x: f.x + 8, y: f.y + 8, w: f.w - 16, h: 34 }, 4, C.green);
  fitText(ctx, words('sign.cold'), f.x + f.w / 2, f.y + 25, f.w - 32, 700, 16, FONT_UI, C.paper);
  const doorW = (f.w - 24) / 3;
  const rand = seeded(31);
  for (let d = 0; d < 3; d++) {
    const dx = f.x + 8 + d * (doorW + 4);
    const inner = { x: dx, y: f.y + 50, w: doorW, h: f.h - 62 };
    fillRect(ctx, inner, vGradient(ctx, inner.y, inner.y + inner.h, [[0, '#eaf7fb'], [1, '#a9d3e2']]));
    for (let s = 0; s < 5; s++) {
      const sy = inner.y + 18 + s * (inner.h / 5);
      fillRect(ctx, { x: inner.x + 4, y: sy + 52, w: inner.w - 8, h: 4 }, 'rgba(120,150,165,0.6)');
      for (let bx = inner.x + 8; bx < inner.x + inner.w - 12; bx += 14) {
        const bh = 34 + rand() * 14;
        roundRect(ctx, { x: bx, y: sy + 52 - bh, w: 11, h: bh }, 4, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)]);
      }
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#5c6b73';
    ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);
    fillRect(ctx, { x: inner.x + inner.w - 12, y: inner.y + inner.h / 2 - 50, w: 5, h: 100 }, '#cfd6db');
    // Cold glass reflection.
    fillRect(ctx, { x: inner.x + 6, y: inner.y, w: 6, h: inner.h }, 'rgba(255,255,255,0.35)');
  }
}

function paintCounterWall(ctx: Ctx): void {
  const sign = LAYOUT.brandSign;
  roundRect(ctx, sign, 8, C.green, '#155a44', 3);
  text(ctx, STORE_NAME, sign.x + sign.w / 2, sign.y + sign.h / 2 + 1, `400 30px ${FONT_DISPLAY}`, C.paper);
  // Back shelf behind the counter: phone cards, batteries, small boxes.
  const b = LAYOUT.backShelf;
  roundRect(ctx, b, 4, '#9b6b45', '#7a5236', 3);
  const rand = seeded(47);
  for (let row = 0; row < 2; row++) {
    const y = b.y + 10 + row * 60;
    fillRect(ctx, { x: b.x + 6, y: y + 50, w: b.w - 12, h: 6 }, '#6e4a30');
    for (let x = b.x + 12; x < b.x + b.w - 20; x += 22) {
      const h = 22 + rand() * 22;
      roundRect(ctx, { x, y: y + 50 - h, w: 18, h }, 2, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)]);
    }
  }
  // Clock face (the hands are drawn by the scene, from the in-game time).
  const c = DETAIL.clockCenter;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2f36';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = '#fbf8ef';
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.sin(a) * (c.r - 4), c.y - Math.cos(a) * (c.r - 4));
    ctx.lineTo(c.x + Math.sin(a) * (c.r - 4 - len), c.y - Math.cos(a) * (c.r - 4 - len));
    ctx.strokeStyle = C.text;
    ctx.lineWidth = i % 3 === 0 ? 3 : 2;
    ctx.stroke();
  }
}

function paintDoor(ctx: Ctx, r: Rect, body: string, edge: string, label: string): void {
  fillRect(ctx, { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 8 }, '#6d5a3a');
  fillRect(ctx, r, body);
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.strokeRect(r.x + 10, r.y + 14, r.w - 20, r.h * 0.38);
  ctx.strokeRect(r.x + 10, r.y + r.h * 0.46, r.w - 20, r.h * 0.46);
  const plate = Math.min(80, r.w - 12);
  roundRect(ctx, { x: r.x + r.w / 2 - Math.min(40, r.w / 2 - 6), y: r.y + 40, w: plate, h: 26 }, 4, C.paper, '#c8c2b4');
  fitText(ctx, label, r.x + r.w / 2, r.y + 54, plate - 8, 700, label.length > 6 ? 11 : 13, FONT_UI, C.text);
}

function paintHallway(ctx: Ctx): void {
  glow(ctx, 1950, 210, 260, '#fff2c4', 0.35, 0.8);
  fillRect(ctx, { x: 1946, y: WALL_TOP + 28, w: 2, h: 70 }, '#3a3a3a');
  roundRect(ctx, { x: 1936, y: WALL_TOP + 96, w: 22, h: 26 }, 10, '#fff6d6');

  const back = LAYOUT.backroomDoor;
  paintDoor(ctx, back, '#5f7a6f', '#4a6157', words('sign.staff'));
  roundRect(ctx, { x: back.x + back.w - 22, y: back.y + 170, w: 10, h: 28 }, 3, '#c9cfd3');

  const wc = LAYOUT.restroomDoor;
  paintDoor(ctx, wc, '#9b6b45', '#7a5236', words('sign.wc'));
  roundRect(ctx, { x: wc.x + wc.w - 18, y: wc.y + 160, w: 8, h: 24 }, 3, '#d9c28a');
  // Light leaking under the restroom door.
  fillRect(ctx, { x: wc.x + 6, y: FLOOR_Y - 4, w: wc.w - 12, h: 4 }, 'rgba(255,246,214,0.9)');

  const st = LAYOUT.storageDoor;
  paintDoor(ctx, st, '#626a71', '#4c535a', words('sign.storage'));
  for (let y = st.y + 90; y < st.y + st.h - 10; y += 18) fillRect(ctx, { x: st.x + 6, y, w: st.w - 12, h: 3 }, 'rgba(0,0,0,0.18)');
  // Padlock and hasp.
  fillRect(ctx, { x: st.x + 6, y: st.y + 176, w: 28, h: 10 }, '#9aa1a6');
  ctx.beginPath();
  ctx.arc(st.x + 20, st.y + 196, 7, Math.PI, 0);
  ctx.strokeStyle = '#8a7a45';
  ctx.lineWidth = 4;
  ctx.stroke();
  roundRect(ctx, { x: st.x + 11, y: st.y + 196, w: 18, h: 16 }, 3, '#c9a24a');
}

function paintCctv(ctx: Ctx): void {
  const m = LAYOUT.cctv;
  // Bracket to the corner.
  fillRect(ctx, { x: m.x + m.w / 2 - 4, y: WALL_TOP + 28, w: 8, h: m.y - WALL_TOP - 28 }, '#4a4f55');
  roundRect(ctx, m, 8, '#16191f', '#0b0d11', 3);
  DETAIL.cctvFeeds.forEach((feed, i) => {
    fillRect(ctx, feed, vGradient(ctx, feed.y, feed.y + feed.h, [[0, '#1f3340'], [1, '#0f1c24']]));
    // Very rough shapes of what each camera sees.
    ctx.fillStyle = 'rgba(170,210,220,0.22)';
    if (i === 0) ctx.fillRect(feed.x + 8, feed.y + 6, 22, 30);
    if (i === 1) {
      ctx.fillRect(feed.x + 8, feed.y + 10, 14, 26);
      ctx.fillRect(feed.x + 30, feed.y + 10, 14, 26);
    }
    if (i === 2) ctx.fillRect(feed.x + 6, feed.y + 24, 50, 12);
    text(ctx, `CAM ${i + 1}`, feed.x + 4, feed.y + 7, `600 8px ${FONT_UI}`, 'rgba(247,244,236,0.7)', 'left');
  });
  ctx.beginPath();
  ctx.arc(m.x + m.w - 10, m.y + m.h - 8, 3, 0, Math.PI * 2);
  ctx.fillStyle = C.danger;
  ctx.fill();
}

function paintCounter(ctx: Ctx): void {
  const c = LAYOUT.counter;
  glow(ctx, c.x + c.w / 2, c.y + c.h, c.w * 0.62, '#3c2814', 0.45, 0.2);
  // Top surface.
  fillRect(ctx, { x: c.x - 10, y: c.y, w: c.w + 20, h: 30 }, vGradient(ctx, c.y, c.y + 30, [[0, '#b98258'], [1, '#9a6a45']]));
  // Front face with panels.
  fillRect(ctx, { x: c.x, y: c.y + 30, w: c.w, h: c.h - 30 }, C.wood);
  for (let i = 0; i < 4; i++) {
    const pw = (c.w - 50) / 4;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6f452c';
    ctx.strokeRect(c.x + 10 + i * (pw + 10), c.y + 48, pw, c.h - 90);
  }
  fillRect(ctx, { x: c.x, y: c.y + c.h - 24, w: c.w, h: 24 }, '#5e3b25');
  // Brand strip on the counter front.
  fillRect(ctx, { x: c.x, y: c.y + 30, w: c.w, h: 10 }, C.green);

  // Register.
  const r = LAYOUT.register;
  roundRect(ctx, { x: r.x, y: r.y + 40, w: r.w, h: r.h - 40 }, 6, '#2b2f36');
  roundRect(ctx, { x: r.x + 14, y: r.y, w: r.w - 28, h: 44 }, 4, '#1b1f27', '#3b414b');
  fillRect(ctx, { x: r.x + 20, y: r.y + 6, w: r.w - 40, h: 32 }, '#0e2a22');
  text(ctx, '0412', r.x + r.w / 2, r.y + 22, `400 18px ${FONT_DISPLAY}`, '#7fe0b4');
  for (let k = 0; k < 8; k++) roundRect(ctx, { x: r.x + 12 + (k % 4) * 26, y: r.y + 52 + Math.floor(k / 4) * 18, w: 20, h: 12 }, 2, '#4a515c');

  // Receipt printer with a strip of paper.
  const p = LAYOUT.printer;
  roundRect(ctx, p, 6, '#d6cfbf', '#a9a291', 2);
  fillRect(ctx, { x: p.x + 12, y: p.y + 10, w: p.w - 24, h: 5 }, '#6d675a');
  fillRect(ctx, { x: p.x + 16, y: p.y - 18, w: p.w - 32, h: 28 }, C.paper);
  fillRect(ctx, { x: p.x + 20, y: p.y - 12, w: p.w - 44, h: 2 }, '#b9b3a5');
  fillRect(ctx, { x: p.x + 20, y: p.y - 6, w: p.w - 52, h: 2 }, '#b9b3a5');

  // Phone in a stand.
  const ph = LAYOUT.phone;
  fillRect(ctx, { x: ph.x + 8, y: ph.y + ph.h - 6, w: ph.w - 16, h: 6 }, '#3a3f46');
  roundRect(ctx, { x: ph.x + 6, y: ph.y, w: ph.w - 12, h: ph.h - 8 }, 7, '#121418', '#2c3038');
  roundRect(ctx, { x: ph.x + 10, y: ph.y + 6, w: ph.w - 20, h: ph.h - 22 }, 4, '#1c2a3a');
  fillRect(ctx, { x: ph.x + 14, y: ph.y + 14, w: ph.w - 28, h: 3 }, withAlpha(C.paper, 0.4));

  // Gum stand at the end of the counter.
  roundRect(ctx, { x: c.x + c.w - 70, y: c.y - 46, w: 56, h: 46 }, 4, '#c8b07a', '#9b8350');
  for (let i = 0; i < 3; i++) fillRect(ctx, { x: c.x + c.w - 64 + i * 17, y: c.y - 40, w: 13, h: 30 }, PRODUCT_COLORS[i + 2]);
}
