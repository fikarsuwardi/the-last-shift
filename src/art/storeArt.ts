import { COLORS, FONT_DISPLAY, FONT_UI, STAGE, STORE_NAME } from '../config';
import { DETAIL, FLOOR_Y, LAYOUT, WALL_TOP, type Rect } from '../store/layout';
import { castShadow, contactShadow, fillRect, fitText, glow, hGradient, roundRect, seeded, shadeOver, speckle, text, vGradient, withAlpha, type Ctx, type Words } from './paint';

/**
 * The store interior at night, painted into the `store` texture. Everything is placed from
 * src/store/layout.ts so hotspots line up. Real art can replace the texture later.
 * The signs are in the player's language: the texture is painted again when it changes.
 *
 * Light: five fluorescent tubes in the ceiling throw pools of cold white light on a worn cream
 * wall; between them the wall falls into shade. The floor is glossy vinyl that reflects the
 * tubes, the fridge and the night outside. The street is dark and wet behind the glass.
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
  frame: '#1f2a28',
  frameEdge: '#3c4a46',
  metal: '#8e979e',
  metalDark: '#5d666d',
  tube: '#f4fbf6',
};

const HALLWAY_X = 1760;
const W = STAGE.width;
const H = STAGE.height;
const TILE_TOP = FLOOR_Y - 150;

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
  paintAtmosphere(ctx);
}

function paintWall(ctx: Ctx): void {
  // A worn cream wall, darker than the lit pools painted over it.
  fillRect(ctx, { x: 0, y: WALL_TOP, w: W, h: FLOOR_Y - WALL_TOP }, vGradient(ctx, WALL_TOP, FLOOR_Y, [[0, '#c4b998'], [0.6, '#b0a27c'], [1, '#998a66']]));
  speckle(ctx, { x: 0, y: WALL_TOP + 30, w: W, h: TILE_TOP - WALL_TOP - 40 }, 5, 900, 'rgba(90,70,40,0.05)', 3);
  // Lower wall: pale green tiles with grout and a cap rail.
  fillRect(ctx, { x: 0, y: TILE_TOP, w: W, h: FLOOR_Y - TILE_TOP }, vGradient(ctx, TILE_TOP, FLOOR_Y, [[0, '#b4c2ad'], [1, '#93a28d']]));
  for (let y = TILE_TOP + 30; y < FLOOR_Y - 18; y += 30) fillRect(ctx, { x: 0, y, w: W, h: 2 }, 'rgba(60,75,60,0.28)');
  for (let row = 0, y = TILE_TOP; y < FLOOR_Y - 18; y += 30, row++) {
    for (let x = row % 2 === 0 ? 0 : 20; x < W; x += 40) fillRect(ctx, { x, y, w: 2, h: 30 }, 'rgba(60,75,60,0.22)');
  }
  fillRect(ctx, { x: 0, y: TILE_TOP - 8, w: W, h: 8 }, '#7f8e7a');
  fillRect(ctx, { x: 0, y: TILE_TOP - 8, w: W, h: 2 }, 'rgba(255,255,255,0.35)');
  fillRect(ctx, { x: 0, y: TILE_TOP, w: W, h: 6 }, 'rgba(20,30,20,0.18)');
  // Pools of tube light on the wall.
  for (const x of DETAIL.tubes) {
    glow(ctx, x, WALL_TOP + 40, 400, '#fff8e2', 0.5, 1.15);
    glow(ctx, x, WALL_TOP + 30, 200, '#fffdf4', 0.35, 0.9);
  }
  // Brand stripe under the ceiling, lit from below by the tubes.
  fillRect(ctx, { x: 0, y: WALL_TOP, w: W, h: 24 }, vGradient(ctx, WALL_TOP, WALL_TOP + 24, [[0, '#17604a'], [1, C.green]]));
  fillRect(ctx, { x: 0, y: WALL_TOP + 24, w: W, h: 4 }, '#2f9c77');
  fillRect(ctx, { x: 0, y: WALL_TOP + 28, w: W, h: 10 }, 'rgba(20,40,30,0.18)');
  // Skirting board.
  fillRect(ctx, { x: 0, y: FLOOR_Y - 18, w: W, h: 18 }, vGradient(ctx, FLOOR_Y - 18, FLOOR_Y, [[0, '#6f7d6a'], [1, '#4f5a4b']]));
  fillRect(ctx, { x: 0, y: FLOOR_Y - 18, w: W, h: 2 }, 'rgba(255,255,255,0.25)');
  // The back hallway is darker: further from the lights.
  fillRect(ctx, { x: HALLWAY_X - 160, y: WALL_TOP + 28, w: W - HALLWAY_X + 160, h: FLOOR_Y - WALL_TOP - 28 }, hGradient(ctx, HALLWAY_X - 160, W, [[0, 'rgba(30,20,10,0)'], [0.4, 'rgba(30,20,10,0.25)'], [1, 'rgba(15,10,5,0.5)']]));
  fillRect(ctx, { x: HALLWAY_X - 8, y: WALL_TOP + 28, w: 8, h: FLOOR_Y - WALL_TOP - 28 }, vGradient(ctx, WALL_TOP, FLOOR_Y, [[0, '#8d8264'], [1, '#6d6249']]));
}

function paintCeiling(ctx: Ctx): void {
  fillRect(ctx, { x: 0, y: 0, w: W, h: WALL_TOP }, vGradient(ctx, 0, WALL_TOP, [[0, '#8c8670'], [1, '#aaa38a']]));
  // Ceiling tiles.
  for (let x = 0; x < W; x += 120) fillRect(ctx, { x, y: 0, w: 2, h: WALL_TOP }, 'rgba(50,45,30,0.25)');
  fillRect(ctx, { x: 0, y: 22, w: W, h: 2 }, 'rgba(50,45,30,0.25)');
  for (const x of DETAIL.tubes) {
    glow(ctx, x, DETAIL.tubeY, 320, '#fffdf2', 0.55, 0.5);
    roundRect(ctx, { x: x - 120, y: DETAIL.tubeY - 11, w: 240, h: 22 }, 5, '#cfccbd', '#9f9a85', 2);
    roundRect(ctx, { x: x - 110, y: DETAIL.tubeY - 5, w: 220, h: 10 }, 5, C.tube);
    glow(ctx, x, DETAIL.tubeY, 150, '#ffffff', 0.55, 0.22);
  }
}

function paintFloor(ctx: Ctx): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.clip();
  // Glossy vinyl tiles in perspective: the seams run toward a point far above the middle.
  const vpX = W / 2;
  const vpY = FLOOR_Y - 1500;
  const at = (x0: number, y: number): number => vpX + (x0 - vpX) * ((y - vpY) / (FLOOR_Y - vpY));
  const rowsY = [FLOOR_Y, FLOOR_Y + 30, FLOOR_Y + 66, FLOOR_Y + 110, FLOOR_Y + 162, FLOOR_Y + 224, H + 40];
  const cols = 30;
  const step = (W + 1200) / cols;
  for (let r = 0; r < rowsY.length - 1; r++) {
    const y0 = rowsY[r];
    const y1 = rowsY[r + 1];
    for (let i = 0; i < cols; i++) {
      const a = -600 + i * step;
      const b = a + step;
      ctx.beginPath();
      ctx.moveTo(at(a, y0), y0);
      ctx.lineTo(at(b, y0), y0);
      ctx.lineTo(at(b, y1), y1);
      ctx.lineTo(at(a, y1), y1);
      ctx.closePath();
      ctx.fillStyle = (i + r) % 2 === 0 ? '#c3b99e' : '#b4aa8f';
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(70,58,38,0.3)';
  ctx.lineWidth = 2;
  for (const y of rowsY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let i = 0; i <= cols; i++) {
    const a = -600 + i * step;
    ctx.beginPath();
    ctx.moveTo(at(a, FLOOR_Y), FLOOR_Y);
    ctx.lineTo(at(a, H + 40), H + 40);
    ctx.stroke();
  }
  speckle(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, 9, 900, 'rgba(60,48,28,0.08)', 3);
  // Reflections in the gloss: a streak under every tube, the cold fridge, the dark glass front.
  for (const x of DETAIL.tubes) {
    glow(ctx, x, FLOOR_Y, 150, '#fff8e2', 0.3, 1.5);
    glow(ctx, x, FLOOR_Y, 60, '#ffffff', 0.25, 2.6);
  }
  const f = LAYOUT.fridge;
  glow(ctx, f.x + f.w / 2, FLOOR_Y, f.w * 0.55, '#c8ebfa', 0.4, 1.5);
  const winX = LAYOUT.window.x + LAYOUT.window.w / 2;
  const doorX = LAYOUT.door.x + LAYOUT.door.w / 2;
  glow(ctx, winX, FLOOR_Y, LAYOUT.window.w * 0.7, '#2c4a72', 0.5, 1.1);
  glow(ctx, doorX, FLOOR_Y, LAYOUT.door.w * 0.8, '#2c4a72', 0.4, 1.4);
  glow(ctx, 1950, FLOOR_Y, 200, '#ffe6a8', 0.2, 1.2);
  // Light falls off toward the front; the hallway floor is dimmer.
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, vGradient(ctx, FLOOR_Y, H, [[0, 'rgba(30,22,12,0)'], [1, 'rgba(25,18,10,0.5)']]));
  fillRect(ctx, { x: HALLWAY_X - 160, y: FLOOR_Y, w: W - HALLWAY_X + 160, h: H - FLOOR_Y }, hGradient(ctx, HALLWAY_X - 160, W, [[0, 'rgba(25,16,8,0)'], [0.4, 'rgba(25,16,8,0.25)'], [1, 'rgba(20,12,6,0.4)']]));
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: 10 }, vGradient(ctx, FLOOR_Y, FLOOR_Y + 10, [[0, 'rgba(30,22,10,0.4)'], [1, 'rgba(30,22,10,0)']]));
  ctx.restore();
  // Door mat.
  const mat = LAYOUT.doorMat;
  contactShadow(ctx, mat.x + mat.w / 2, mat.y + mat.h, mat.w, 0.3, 8);
  roundRect(ctx, mat, 6, '#173f33', '#0f2c24', 2);
  for (let x = mat.x + 8; x < mat.x + mat.w - 6; x += 6) fillRect(ctx, { x, y: mat.y + 4, w: 2, h: mat.h - 8 }, 'rgba(0,0,0,0.15)');
  fitText(ctx, words('sign.welcome'), mat.x + mat.w / 2, mat.y + mat.h / 2, mat.w - 20, 700, 16, FONT_UI, 'rgba(247,244,236,0.35)');
}

function paintOutside(ctx: Ctx, area: Rect): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(DETAIL.windowGlass.x, DETAIL.windowGlass.y, DETAIL.windowGlass.w, DETAIL.windowGlass.h);
  ctx.rect(DETAIL.doorGlass.x, DETAIL.doorGlass.y, DETAIL.doorGlass.w, DETAIL.doorGlass.h);
  ctx.clip();
  fillRect(ctx, area, vGradient(ctx, area.y, area.y + area.h, [[0, '#060c17'], [0.55, '#0d1727'], [1, '#132034']]));
  // Buildings across the street, a few windows still lit.
  const rand = seeded(7);
  let x = area.x - 10;
  while (x < area.x + area.w) {
    const w = 60 + rand() * 70;
    const top = area.y + 60 + rand() * 120;
    fillRect(ctx, { x, y: top, w: w - 6, h: 380 }, rand() < 0.5 ? '#0a1422' : '#0c1828');
    fillRect(ctx, { x, y: top, w: w - 6, h: 3 }, 'rgba(120,150,190,0.12)');
    for (let wy = top + 18; wy < area.y + 330; wy += 34) {
      for (let wx = x + 10; wx < x + w - 20; wx += 22) {
        const r = rand();
        if (r < 0.1) fillRect(ctx, { x: wx, y: wy, w: 10, h: 14 }, 'rgba(255,226,150,0.55)');
        else if (r < 0.13) fillRect(ctx, { x: wx, y: wy, w: 10, h: 14 }, 'rgba(150,200,255,0.35)');
      }
    }
    x += w;
  }
  // Road, crossing stripes and the wet shine.
  const roadY = area.y + 350;
  fillRect(ctx, { x: area.x, y: roadY - 10, w: area.w, h: 10 }, '#1d2738');
  fillRect(ctx, { x: area.x, y: roadY, w: area.w, h: area.h }, vGradient(ctx, roadY, area.y + area.h, [[0, '#18233a'], [1, '#0e1626']]));
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = 'rgba(247,244,236,0.2)';
    ctx.beginPath();
    const sx = area.x + 10 + i * 52;
    ctx.moveTo(sx, roadY + 40);
    ctx.lineTo(sx + 30, roadY + 40);
    ctx.lineTo(sx + 44, roadY + 90);
    ctx.lineTo(sx + 10, roadY + 90);
    ctx.fill();
  }
  // Street lamp, its cone of light in the rain and its long reflection on the wet road.
  fillRect(ctx, { x: 214, y: area.y + 40, w: 6, h: 330 }, '#070d16');
  fillRect(ctx, { x: 196, y: area.y + 36, w: 44, h: 8 }, '#070d16');
  ctx.fillStyle = 'rgba(255,226,150,0.08)';
  ctx.beginPath();
  ctx.moveTo(206, area.y + 46);
  ctx.lineTo(232, area.y + 46);
  ctx.lineTo(300, roadY + 20);
  ctx.lineTo(140, roadY + 20);
  ctx.closePath();
  ctx.fill();
  glow(ctx, 218, area.y + 52, 150, C.interior, 0.42);
  glow(ctx, 218, roadY + 60, 120, C.interior, 0.2, 0.4);
  fillRect(ctx, { x: 208, y: roadY + 24, w: 20, h: 150 }, vGradient(ctx, roadY + 24, roadY + 174, [[0, 'rgba(255,226,150,0.22)'], [1, 'rgba(255,226,150,0)']]));
  // Traffic light (the amber lamp is animated by the scene), and its smear on the road.
  const t = DETAIL.trafficAmber;
  roundRect(ctx, { x: t.x - 11, y: t.y - 30, w: 22, h: 60 }, 5, '#04080e');
  fillRect(ctx, { x: t.x - 2, y: t.y + 30, w: 4, h: 90 }, '#04080e');
  for (const dy of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.arc(t.x, t.y + dy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1a222e';
    ctx.fill();
  }
  fillRect(ctx, { x: t.x - 5, y: roadY + 30, w: 10, h: 90 }, vGradient(ctx, roadY + 30, roadY + 120, [[0, 'rgba(245,185,65,0.16)'], [1, 'rgba(245,185,65,0)']]));
  // A cold haze of rain, thicker near the ground.
  fillRect(ctx, area, vGradient(ctx, area.y, area.y + area.h, [[0, 'rgba(58,90,120,0.1)'], [1, 'rgba(58,90,120,0.24)']]));
  // The store's own light reflected in the glass, faint at the bottom.
  fillRect(ctx, area, vGradient(ctx, area.y, area.y + area.h, [[0, 'rgba(255,245,215,0)'], [0.7, 'rgba(255,245,215,0.03)'], [1, 'rgba(255,245,215,0.1)']]));
  ctx.restore();
  // Glass sheen.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  for (const sx of [70, 180, 330, 430]) {
    ctx.beginPath();
    ctx.moveTo(sx, area.y);
    ctx.lineTo(sx + 40, area.y);
    ctx.lineTo(sx - 60, area.y + area.h);
    ctx.lineTo(sx - 100, area.y + area.h);
    ctx.fill();
  }
  ctx.restore();
}

/** An aluminium frame: dark body with a lit inner edge. */
function frameRect(ctx: Ctx, r: Rect, width: number): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = C.frame;
  ctx.strokeRect(r.x + width / 2, r.y + width / 2, r.w - width, r.h - width);
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.frameEdge;
  ctx.strokeRect(r.x + width - 1, r.y + width - 1, r.w - width * 2 + 2, r.h - width * 2 + 2);
}

function paintEntrance(ctx: Ctx): void {
  const win = LAYOUT.window;
  const door = LAYOUT.door;
  paintOutside(ctx, { x: win.x, y: win.y, w: door.x + door.w - win.x, h: FLOOR_Y - win.y });
  // Window frame, mullion and sill.
  frameRect(ctx, win, 12);
  fillRect(ctx, { x: win.x + win.w / 2 - 4, y: win.y, w: 8, h: win.h }, C.frame);
  fillRect(ctx, { x: win.x + win.w / 2 - 4, y: win.y, w: 2, h: win.h }, C.frameEdge);
  fillRect(ctx, { x: win.x - 8, y: win.y + win.h, w: win.w + 16, h: 14 }, vGradient(ctx, win.y + win.h, win.y + win.h + 14, [[0, '#a89c7a'], [1, '#7d7258']]));
  fillRect(ctx, { x: win.x - 8, y: win.y + win.h, w: win.w + 16, h: 2 }, 'rgba(255,255,255,0.3)');
  // Door frame, push bar, sticker, chime.
  ctx.lineWidth = 16;
  ctx.strokeStyle = C.frame;
  ctx.strokeRect(door.x + 8, door.y + 8, door.w - 16, door.h - 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.frameEdge;
  ctx.strokeRect(door.x + 16, door.y + 16, door.w - 32, door.h - 24);
  roundRect(ctx, { x: door.x + 18, y: door.y + 250, w: door.w - 36, h: 12 }, 4, vGradient(ctx, door.y + 250, door.y + 262, [[0, '#dfe5e8'], [1, '#8c969c']]));
  fitText(ctx, words('sign.push'), door.x + door.w / 2, door.y + 280, door.w - 44, 700, 14, FONT_UI, 'rgba(247,244,236,0.55)');
  glow(ctx, door.x + door.w / 2, door.y + 110, 52, '#2f9c77', 0.35);
  ctx.beginPath();
  ctx.arc(door.x + door.w / 2, door.y + 110, 32, 0, Math.PI * 2);
  ctx.fillStyle = C.green;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(247,244,236,0.5)';
  ctx.stroke();
  fitText(ctx, words('sign.open'), door.x + door.w / 2, door.y + 102, 52, 700, 13, FONT_UI, C.paper);
  fitText(ctx, words('sign.hours'), door.x + door.w / 2, door.y + 119, 52, 700, 11, FONT_UI, C.interior);
  fillRect(ctx, { x: door.x + door.w / 2 - 1, y: door.y - 26, w: 2, h: 18 }, '#5a4e2c');
  ctx.beginPath();
  ctx.moveTo(door.x + door.w / 2 - 12, door.y - 4);
  ctx.lineTo(door.x + door.w / 2 + 12, door.y - 4);
  ctx.lineTo(door.x + door.w / 2 + 7, door.y - 14);
  ctx.lineTo(door.x + door.w / 2 - 7, door.y - 14);
  ctx.closePath();
  ctx.fillStyle = vGradient(ctx, door.y - 14, door.y - 4, [[0, '#e8c868'], [1, '#a07e2c']]);
  ctx.fill();
}

const PRODUCT_COLORS = ['#d9903e', '#4f84ad', '#8462a8', '#cfb54e', '#3f9c7e', '#bf6d43', '#6e9cb9', '#a87683', '#e2cf9c', '#c94a3f'];

/** One product on a shelf: a box, a bag or a bottle, with a label band and a highlight. */
function product(ctx: Ctx, x: number, bottom: number, w: number, h: number, color: string, kind: number): void {
  const y = bottom - h;
  if (kind === 0) {
    // Box.
    roundRect(ctx, { x, y, w, h }, 2, color);
    fillRect(ctx, { x, y: y + h * 0.35, w, h: h * 0.28 }, 'rgba(255,255,255,0.28)');
    fillRect(ctx, { x: x + w - 4, y, w: 4, h }, 'rgba(0,0,0,0.18)');
  } else if (kind === 1) {
    // Chip bag: crimped top, round belly.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 4);
    ctx.lineTo(x + w - 2, y + 4);
    ctx.quadraticCurveTo(x + w + 2, y + h * 0.6, x + w - 1, bottom);
    ctx.lineTo(x + 1, bottom);
    ctx.quadraticCurveTo(x - 2, y + h * 0.6, x + 2, y + 4);
    ctx.fill();
    fillRect(ctx, { x: x + 1, y, w: w - 2, h: 5 }, 'rgba(0,0,0,0.25)');
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.55, Math.min(w, h) * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,248,220,0.55)';
    ctx.fill();
  } else {
    // Bottle: neck, cap, label.
    const neck = Math.max(5, w * 0.36);
    roundRect(ctx, { x: x + (w - neck) / 2, y, w: neck, h: h * 0.3 }, 2, color);
    roundRect(ctx, { x: x + (w - neck) / 2 - 1, y: y - 3, w: neck + 2, h: 5 }, 1, '#e9e4d8');
    roundRect(ctx, { x, y: y + h * 0.22, w, h: h * 0.78 }, 4, color);
    fillRect(ctx, { x, y: y + h * 0.45, w, h: h * 0.25 }, 'rgba(255,250,235,0.6)');
    fillRect(ctx, { x: x + 2, y: y + h * 0.25, w: 2, h: h * 0.65 }, 'rgba(255,255,255,0.4)');
  }
}

function paintShelfUnit(ctx: Ctx, r: Rect, seed: number, supplies: boolean): void {
  castShadow(ctx, r, 5, 36, 0.4);
  contactShadow(ctx, r.x + r.w / 2, r.y + r.h - 4, r.w * 1.3, 0.5, 14);
  // Gondola: metal frame around a pegboard back.
  roundRect(ctx, r, 5, vGradient(ctx, r.y, r.y + r.h, [[0, '#a7b0b5'], [1, '#7d868c']]), '#5f686e', 3);
  fillRect(ctx, { x: r.x + 8, y: r.y + 8, w: r.w - 16, h: r.h - 30 }, '#c9cdc6');
  for (let py = r.y + 18; py < r.y + r.h - 30; py += 14) {
    for (let px = r.x + 16; px < r.x + r.w - 12; px += 14) fillRect(ctx, { x: px, y: py, w: 2, h: 2 }, 'rgba(60,60,50,0.25)');
  }
  const rand = seeded(seed);
  const shelves = 4;
  const gap = (r.h - 30) / shelves;
  for (let s = 0; s < shelves; s++) {
    const y = r.y + 20 + s * gap;
    // Shade under the shelf above.
    fillRect(ctx, { x: r.x + 8, y: y - 4, w: r.w - 16, h: 22 }, vGradient(ctx, y - 4, y + 18, [[0, 'rgba(30,30,25,0.32)'], [1, 'rgba(30,30,25,0)']]));
    const bottom = y + gap - 14;
    if (supplies && s === 0) {
      // Three flashlights on hooks.
      for (let i = 0; i < 3; i++) {
        const fx = r.x + 40 + i * 52;
        fillRect(ctx, { x: fx + 8, y: y + 4, w: 3, h: 12 }, '#4a4a4a');
        roundRect(ctx, { x: fx, y: y + 16, w: 20, h: gap - 40 }, 6, '#2a2f35');
        roundRect(ctx, { x: fx - 2, y: y + 16, w: 24, h: 12 }, 4, '#4a525a');
        fillRect(ctx, { x: fx + 3, y: y + 30, w: 3, h: gap - 58 }, 'rgba(255,255,255,0.18)');
        roundRect(ctx, { x: fx + 2, y: y + 18, w: 20, h: 6 }, 2, '#f3e6a2');
      }
    } else if (supplies && s === 2) {
      // First aid corner.
      roundRect(ctx, { x: r.x + 20, y: y + 14, w: 64, h: gap - 32 }, 6, '#f2efe6', '#c8c2b4');
      fillRect(ctx, { x: r.x + 46, y: y + 22, w: 12, h: gap - 48 }, C.green);
      fillRect(ctx, { x: r.x + 34, y: y + 14 + (gap - 32) / 2 - 6, w: 36, h: 12 }, C.green);
      product(ctx, r.x + 96, bottom, 40, gap - 42, '#e2d6c2', 0);
      product(ctx, r.x + 142, bottom, 40, gap - 42, '#d3e3ec', 0);
    } else {
      let x = r.x + 14;
      while (x < r.x + r.w - 24) {
        const kind = supplies ? (rand() < 0.6 ? 0 : 2) : rand() < 0.55 ? 1 : rand() < 0.5 ? 0 : 2;
        const w = kind === 2 ? 12 + rand() * 6 : 18 + rand() * 16;
        const h = gap * (0.45 + rand() * 0.35);
        product(ctx, x, bottom, w, h, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)], kind);
        x += w + 4;
      }
    }
    // Shelf lip with a price strip and little tags.
    fillRect(ctx, { x: r.x + 6, y: bottom, w: r.w - 12, h: 10 }, '#5d666c');
    fillRect(ctx, { x: r.x + 6, y: bottom + 2, w: r.w - 12, h: 7 }, '#f2efe6');
    for (let tx = r.x + 16; tx < r.x + r.w - 20; tx += 38) fillRect(ctx, { x: tx, y: bottom + 3, w: 14, h: 5 }, s % 2 === 0 ? '#f2c94c' : '#f08a5d');
    fillRect(ctx, { x: r.x + 6, y: bottom + 9, w: r.w - 12, h: 3 }, 'rgba(0,0,0,0.25)');
  }
  // Kick plate, then the light: brighter at the top, the far side and the base in shade.
  fillRect(ctx, { x: r.x + 4, y: r.y + r.h - 22, w: r.w - 8, h: 18 }, vGradient(ctx, r.y + r.h - 22, r.y + r.h - 4, [[0, '#6a7378'], [1, '#4c5459']]));
  shadeOver(ctx, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, 0.08, 0.26, 0.16, 'right');
  // Hanging aisle sign.
  const label = words(supplies ? 'sign.supplies' : 'sign.snacks');
  fillRect(ctx, { x: r.x + r.w / 2 - 1, y: r.y - 70, w: 2, h: 40 }, '#5d666c');
  contactShadow(ctx, r.x + r.w / 2, r.y - 6, 150, 0.18, 6);
  roundRect(ctx, { x: r.x + r.w / 2 - 70, y: r.y - 40, w: 140, h: 30 }, 6, vGradient(ctx, r.y - 40, r.y - 10, [[0, '#24896a'], [1, '#18654c']]), '#0f4f3b', 2);
  fitText(ctx, label, r.x + r.w / 2, r.y - 25, 128, 700, 15, FONT_UI, C.paper);
}

function paintShelves(ctx: Ctx): void {
  paintShelfUnit(ctx, LAYOUT.shelfA, 11, false);
  paintShelfUnit(ctx, LAYOUT.shelfB, 23, true);
}

function paintFridge(ctx: Ctx): void {
  const f = LAYOUT.fridge;
  // Cold light spilling out on the wall and floor.
  glow(ctx, f.x + f.w / 2, f.y + f.h / 2, 300, '#cdefff', 0.28, 1.3);
  castShadow(ctx, f, 6, 40, 0.45);
  contactShadow(ctx, f.x + f.w / 2, f.y + f.h, f.w * 1.2, 0.4, 12);
  roundRect(ctx, f, 6, vGradient(ctx, f.y, f.y + f.h, [[0, '#2f383e'], [1, '#1f262b']]), '#151a1e', 3);
  // Lit header sign.
  roundRect(ctx, { x: f.x + 8, y: f.y + 8, w: f.w - 16, h: 34 }, 4, vGradient(ctx, f.y + 8, f.y + 42, [[0, '#2a9a76'], [1, '#1a6b52']]));
  glow(ctx, f.x + f.w / 2, f.y + 25, 120, '#5fd3a8', 0.18, 0.3);
  fitText(ctx, words('sign.cold'), f.x + f.w / 2, f.y + 25, f.w - 32, 700, 16, FONT_UI, C.paper);
  const doorW = (f.w - 24) / 3;
  const rand = seeded(31);
  for (let d = 0; d < 3; d++) {
    const dx = f.x + 8 + d * (doorW + 4);
    const inner = { x: dx, y: f.y + 50, w: doorW, h: f.h - 62 };
    fillRect(ctx, inner, vGradient(ctx, inner.y, inner.y + inner.h, [[0, '#f2fbff'], [0.5, '#d6eef7'], [1, '#9fcadb']]));
    // LED strip along the top of each door.
    fillRect(ctx, { x: inner.x + 4, y: inner.y + 4, w: inner.w - 8, h: 4 }, '#ffffff');
    glow(ctx, inner.x + inner.w / 2, inner.y + 8, inner.w * 0.7, '#ffffff', 0.5, 0.4);
    for (let s = 0; s < 5; s++) {
      const sy = inner.y + 18 + s * (inner.h / 5);
      for (let bx = inner.x + 8; bx < inner.x + inner.w - 12; bx += 14) {
        const bh = 34 + rand() * 14;
        const kind = rand() < 0.75 ? 2 : 0;
        product(ctx, bx, sy + 52, 11, bh, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)], kind);
      }
      fillRect(ctx, { x: inner.x + 4, y: sy + 52, w: inner.w - 8, h: 4 }, 'rgba(110,140,155,0.75)');
      fillRect(ctx, { x: inner.x + 4, y: sy + 56, w: inner.w - 8, h: 6 }, 'rgba(60,90,105,0.15)');
    }
    // Frosted glass, the door frame and a chrome handle.
    fillRect(ctx, inner, vGradient(ctx, inner.y, inner.y + inner.h, [[0, 'rgba(255,255,255,0.0)'], [0.85, 'rgba(235,248,255,0.12)'], [1, 'rgba(235,248,255,0.4)']]));
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3d4b52';
    ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);
    roundRect(ctx, { x: inner.x + inner.w - 12, y: inner.y + inner.h / 2 - 50, w: 5, h: 100 }, 2, hGradient(ctx, inner.x + inner.w - 12, inner.x + inner.w - 7, [[0, '#f4f7f8'], [1, '#8f9aa0']]));
    // Cold glass reflection.
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(inner.x + 6, inner.y);
    ctx.lineTo(inner.x + 22, inner.y);
    ctx.lineTo(inner.x + 6, inner.y + inner.h * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Base grille.
  fillRect(ctx, { x: f.x + 4, y: f.y + f.h - 10, w: f.w - 8, h: 8 }, '#11161a');
  for (let gx = f.x + 10; gx < f.x + f.w - 10; gx += 8) fillRect(ctx, { x: gx, y: f.y + f.h - 9, w: 3, h: 6 }, '#323b41');
}

function paintCounterWall(ctx: Ctx): void {
  const sign = LAYOUT.brandSign;
  // A lit sign: glow on the wall, then the box with an inner highlight.
  glow(ctx, sign.x + sign.w / 2, sign.y + sign.h / 2, sign.w * 0.75, '#4fd1a1', 0.22, 0.45);
  roundRect(ctx, sign, 8, vGradient(ctx, sign.y, sign.y + sign.h, [[0, '#24916f'], [1, '#166249']]), '#0e4a37', 3);
  roundRect(ctx, { x: sign.x + 5, y: sign.y + 5, w: sign.w - 10, h: sign.h - 10 }, 5, undefined, 'rgba(247,244,236,0.25)', 1.5);
  text(ctx, STORE_NAME, sign.x + sign.w / 2, sign.y + sign.h / 2 + 1, `400 30px ${FONT_DISPLAY}`, C.paper);
  // Back shelf behind the counter: phone cards, batteries, small boxes.
  const b = LAYOUT.backShelf;
  castShadow(ctx, b, 4, 24, 0.35);
  roundRect(ctx, b, 4, vGradient(ctx, b.y, b.y + b.h, [[0, '#8f6340'], [1, '#6e4a30']]), '#563824', 3);
  const rand = seeded(47);
  for (let row = 0; row < 2; row++) {
    const y = b.y + 10 + row * 60;
    fillRect(ctx, { x: b.x + 6, y: y - 2, w: b.w - 12, h: 18 }, 'rgba(20,10,5,0.25)');
    for (let x = b.x + 12; x < b.x + b.w - 20; x += 22) {
      const h = 22 + rand() * 22;
      product(ctx, x, y + 50, 18, h, PRODUCT_COLORS[Math.floor(rand() * PRODUCT_COLORS.length)], 0);
    }
    fillRect(ctx, { x: b.x + 6, y: y + 50, w: b.w - 12, h: 6 }, '#5a3b26');
    fillRect(ctx, { x: b.x + 6, y: y + 50, w: b.w - 12, h: 2 }, 'rgba(255,220,180,0.25)');
  }
  // Clock face (the hands are drawn by the scene, from the in-game time).
  const c = DETAIL.clockCenter;
  contactShadow(ctx, c.x + 4, c.y + c.r + 4, c.r * 2.4, 0.18, 8);
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2);
  ctx.fillStyle = vGradient(ctx, c.y - c.r, c.y + c.r, [[0, '#3a4048'], [1, '#1c2026']]);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = vGradient(ctx, c.y - c.r, c.y + c.r, [[0, '#fdfbf4'], [1, '#e6e0d0']]);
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
  // Glass glare across the face.
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(c.x - c.r * 0.35, c.y - c.r * 0.45, c.r * 0.55, c.r * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintDoor(ctx: Ctx, r: Rect, body: string, edge: string, label: string): void {
  contactShadow(ctx, r.x + r.w / 2, FLOOR_Y, r.w * 1.3, 0.3, 8);
  fillRect(ctx, { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 8 }, vGradient(ctx, r.y, r.y + r.h, [[0, '#5d4c30'], [1, '#43361f']]));
  fillRect(ctx, r, body);
  // Lit from the ceiling, darker at the bottom.
  fillRect(ctx, r, vGradient(ctx, r.y, r.y + r.h, [[0, 'rgba(255,245,220,0.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(10,8,5,0.3)']]));
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.strokeRect(r.x + 10, r.y + 14, r.w - 20, r.h * 0.38);
  ctx.strokeRect(r.x + 10, r.y + r.h * 0.46, r.w - 20, r.h * 0.46);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(r.x + 12, r.y + 16, r.w - 24, r.h * 0.38 - 4);
  ctx.strokeRect(r.x + 12, r.y + r.h * 0.46 + 2, r.w - 24, r.h * 0.46 - 4);
  const plate = Math.min(80, r.w - 12);
  roundRect(ctx, { x: r.x + r.w / 2 - Math.min(40, r.w / 2 - 6), y: r.y + 40, w: plate, h: 26 }, 4, C.paper, '#c8c2b4');
  fitText(ctx, label, r.x + r.w / 2, r.y + 54, plate - 8, 700, label.length > 6 ? 11 : 13, FONT_UI, C.text);
}

function paintHallway(ctx: Ctx): void {
  // A single bare bulb: a warm pool in the dim hallway.
  glow(ctx, 1950, 230, 300, '#ffe6a8', 0.38, 0.9);
  fillRect(ctx, { x: 1946, y: WALL_TOP + 28, w: 2, h: 70 }, '#2a2a2a');
  roundRect(ctx, { x: 1938, y: WALL_TOP + 90, w: 18, h: 10 }, 3, '#4a4a4a');
  roundRect(ctx, { x: 1936, y: WALL_TOP + 98, w: 22, h: 26 }, 10, '#fff8dc');
  glow(ctx, 1947, WALL_TOP + 111, 40, '#ffffff', 0.7);

  const back = LAYOUT.backroomDoor;
  paintDoor(ctx, back, '#57705f', '#435749', words('sign.staff'));
  roundRect(ctx, { x: back.x + back.w - 22, y: back.y + 170, w: 10, h: 28 }, 3, hGradient(ctx, back.x + back.w - 22, back.x + back.w - 12, [[0, '#eef1f2'], [1, '#8f989d']]));

  const wc = LAYOUT.restroomDoor;
  paintDoor(ctx, wc, '#8d6142', '#6e4b33', words('sign.wc'));
  roundRect(ctx, { x: wc.x + wc.w - 18, y: wc.y + 160, w: 8, h: 24 }, 3, '#d9c28a');
  // Light leaking under the restroom door, and onto the floor.
  fillRect(ctx, { x: wc.x + 6, y: FLOOR_Y - 4, w: wc.w - 12, h: 4 }, 'rgba(255,246,214,0.95)');
  glow(ctx, wc.x + wc.w / 2, FLOOR_Y + 6, wc.w * 0.8, '#fff6d6', 0.3, 0.2);

  const st = LAYOUT.storageDoor;
  paintDoor(ctx, st, '#5b636a', '#454c52', words('sign.storage'));
  for (let y = st.y + 90; y < st.y + st.h - 10; y += 18) {
    fillRect(ctx, { x: st.x + 6, y, w: st.w - 12, h: 3 }, 'rgba(0,0,0,0.22)');
    fillRect(ctx, { x: st.x + 6, y: y + 3, w: st.w - 12, h: 1 }, 'rgba(255,255,255,0.1)');
  }
  // Padlock and hasp.
  fillRect(ctx, { x: st.x + 6, y: st.y + 176, w: 28, h: 10 }, '#9aa1a6');
  ctx.beginPath();
  ctx.arc(st.x + 20, st.y + 196, 7, Math.PI, 0);
  ctx.strokeStyle = '#8a7a45';
  ctx.lineWidth = 4;
  ctx.stroke();
  roundRect(ctx, { x: st.x + 11, y: st.y + 196, w: 18, h: 16 }, 3, vGradient(ctx, st.y + 196, st.y + 212, [[0, '#e3c060'], [1, '#9c7b2c']]));
}

function paintCctv(ctx: Ctx): void {
  const m = LAYOUT.cctv;
  // Bracket to the ceiling, and the screens' blue glow on the wall.
  fillRect(ctx, { x: m.x + m.w / 2 - 4, y: WALL_TOP + 28, w: 8, h: m.y - WALL_TOP - 28 }, '#3d4247');
  glow(ctx, m.x + m.w / 2, m.y + m.h / 2, m.w * 0.9, '#7fb6d6', 0.22, 0.8);
  castShadow(ctx, m, 8, 20, 0.35);
  roundRect(ctx, m, 8, '#14171c', '#07090c', 3);
  DETAIL.cctvFeeds.forEach((feed, i) => {
    fillRect(ctx, feed, vGradient(ctx, feed.y, feed.y + feed.h, [[0, '#26404f'], [1, '#10202a']]));
    // Very rough shapes of what each camera sees.
    ctx.fillStyle = 'rgba(170,210,220,0.25)';
    if (i === 0) ctx.fillRect(feed.x + 8, feed.y + 6, 22, 30);
    if (i === 1) {
      ctx.fillRect(feed.x + 8, feed.y + 10, 14, 26);
      ctx.fillRect(feed.x + 30, feed.y + 10, 14, 26);
    }
    if (i === 2) ctx.fillRect(feed.x + 6, feed.y + 24, 50, 12);
    for (let sy = feed.y; sy < feed.y + feed.h; sy += 3) fillRect(ctx, { x: feed.x, y: sy, w: feed.w, h: 1 }, 'rgba(0,0,0,0.18)');
    text(ctx, `CAM ${i + 1}`, feed.x + 4, feed.y + 7, `600 8px ${FONT_UI}`, 'rgba(247,244,236,0.7)', 'left');
  });
  glow(ctx, m.x + m.w - 10, m.y + m.h - 8, 8, C.danger, 0.6);
  ctx.beginPath();
  ctx.arc(m.x + m.w - 10, m.y + m.h - 8, 3, 0, Math.PI * 2);
  ctx.fillStyle = C.danger;
  ctx.fill();
}

function paintCounter(ctx: Ctx): void {
  const c = LAYOUT.counter;
  contactShadow(ctx, c.x + c.w / 2, c.y + c.h - 2, c.w * 1.25, 0.55, 22);
  // Top surface: wood with a polished edge catching the tube light.
  fillRect(ctx, { x: c.x - 10, y: c.y, w: c.w + 20, h: 30 }, vGradient(ctx, c.y, c.y + 30, [[0, '#c48d62'], [0.4, '#a8744d'], [1, '#86593a']]));
  fillRect(ctx, { x: c.x - 10, y: c.y, w: c.w + 20, h: 3 }, 'rgba(255,240,215,0.55)');
  glow(ctx, 1520, c.y + 8, 220, '#fffcef', 0.25, 0.08);
  // Front face with panels and grain.
  fillRect(ctx, { x: c.x, y: c.y + 30, w: c.w, h: c.h - 30 }, vGradient(ctx, c.y + 30, c.y + c.h, [[0, '#8a5a3b'], [1, '#5f3c27']]));
  const grain = seeded(53);
  for (let i = 0; i < 60; i++) {
    const gy = c.y + 44 + grain() * (c.h - 80);
    fillRect(ctx, { x: c.x + grain() * (c.w - 120), y: gy, w: 60 + grain() * 120, h: 1.5 }, 'rgba(40,20,10,0.18)');
  }
  for (let i = 0; i < 4; i++) {
    const pw = (c.w - 50) / 4;
    const px = c.x + 10 + i * (pw + 10);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#5c3824';
    ctx.strokeRect(px, c.y + 48, pw, c.h - 90);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,220,180,0.22)';
    ctx.strokeRect(px + 3, c.y + 51, pw - 6, c.h - 96);
  }
  fillRect(ctx, { x: c.x, y: c.y + c.h - 24, w: c.w, h: 24 }, '#3f281a');
  // Brand strip on the counter front.
  fillRect(ctx, { x: c.x, y: c.y + 30, w: c.w, h: 10 }, C.green);
  fillRect(ctx, { x: c.x, y: c.y + 30, w: c.w, h: 2 }, 'rgba(255,255,255,0.3)');

  // Register, with its screen glowing on the counter.
  const r = LAYOUT.register;
  contactShadow(ctx, r.x + r.w / 2, r.y + r.h, r.w * 1.1, 0.35, 6);
  roundRect(ctx, { x: r.x, y: r.y + 40, w: r.w, h: r.h - 40 }, 6, vGradient(ctx, r.y + 40, r.y + r.h, [[0, '#3a3f47'], [1, '#22262c']]));
  roundRect(ctx, { x: r.x + 14, y: r.y, w: r.w - 28, h: 44 }, 4, '#1b1f27', '#3b414b');
  glow(ctx, r.x + r.w / 2, r.y + 22, 70, '#7fe0b4', 0.22, 0.6);
  fillRect(ctx, { x: r.x + 20, y: r.y + 6, w: r.w - 40, h: 32 }, '#0b2a20');
  text(ctx, '0412', r.x + r.w / 2, r.y + 22, `400 18px ${FONT_DISPLAY}`, '#86ecbf');
  for (let k = 0; k < 8; k++) roundRect(ctx, { x: r.x + 12 + (k % 4) * 26, y: r.y + 52 + Math.floor(k / 4) * 18, w: 20, h: 12 }, 2, vGradient(ctx, 0, 1, [[0, '#596270'], [1, '#596270']]));
  for (let k = 0; k < 8; k++) fillRect(ctx, { x: r.x + 13 + (k % 4) * 26, y: r.y + 52 + Math.floor(k / 4) * 18, w: 18, h: 2 }, 'rgba(255,255,255,0.2)');

  // Receipt printer with a strip of paper.
  const p = LAYOUT.printer;
  contactShadow(ctx, p.x + p.w / 2, p.y + p.h, p.w * 1.2, 0.35, 5);
  roundRect(ctx, p, 6, vGradient(ctx, p.y, p.y + p.h, [[0, '#e2dccd'], [1, '#b9b2a1']]), '#9b9483', 2);
  fillRect(ctx, { x: p.x + 12, y: p.y + 10, w: p.w - 24, h: 5 }, '#5e594d');
  fillRect(ctx, { x: p.x + 16, y: p.y - 18, w: p.w - 32, h: 28 }, C.paper);
  fillRect(ctx, { x: p.x + 20, y: p.y - 12, w: p.w - 44, h: 2 }, '#b9b3a5');
  fillRect(ctx, { x: p.x + 20, y: p.y - 6, w: p.w - 52, h: 2 }, '#b9b3a5');
  glow(ctx, p.x + p.w - 10, p.y + p.h - 12, 6, '#7fe0b4', 0.8);

  // Phone in a stand, its screen faintly lit.
  const ph = LAYOUT.phone;
  contactShadow(ctx, ph.x + ph.w / 2, ph.y + ph.h, ph.w * 1.2, 0.35, 5);
  fillRect(ctx, { x: ph.x + 8, y: ph.y + ph.h - 6, w: ph.w - 16, h: 6 }, '#3a3f46');
  roundRect(ctx, { x: ph.x + 6, y: ph.y, w: ph.w - 12, h: ph.h - 8 }, 7, '#101216', '#2c3038');
  roundRect(ctx, { x: ph.x + 10, y: ph.y + 6, w: ph.w - 20, h: ph.h - 22 }, 4, vGradient(ctx, ph.y + 6, ph.y + ph.h - 16, [[0, '#24364a'], [1, '#141f2c']]));
  fillRect(ctx, { x: ph.x + 14, y: ph.y + 14, w: ph.w - 28, h: 3 }, withAlpha(C.paper, 0.4));
  fillRect(ctx, { x: ph.x + 14, y: ph.y + 22, w: ph.w - 34, h: 2 }, withAlpha(C.paper, 0.2));

  // Gum stand at the end of the counter.
  contactShadow(ctx, c.x + c.w - 42, c.y, 70, 0.3, 4);
  roundRect(ctx, { x: c.x + c.w - 70, y: c.y - 46, w: 56, h: 46 }, 4, vGradient(ctx, c.y - 46, c.y, [[0, '#d4bd86'], [1, '#a88f5a']]), '#8a7344');
  for (let i = 0; i < 3; i++) product(ctx, c.x + c.w - 64 + i * 17, c.y - 10, 13, 30, PRODUCT_COLORS[i + 2], 0);
}

/** The night around the store: cold light from the glass front, the far corners in shade. */
function paintAtmosphere(ctx: Ctx): void {
  const glassMid = (LAYOUT.window.x + LAYOUT.door.x + LAYOUT.door.w) / 2;
  glow(ctx, glassMid, FLOOR_Y - 120, 640, '#2a4870', 0.16, 0.8);
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, vGradient(ctx, 0, H, [[0, 'rgba(10,10,20,0.16)'], [0.2, 'rgba(10,10,20,0)'], [0.85, 'rgba(10,10,20,0)'], [1, 'rgba(10,10,20,0.2)']]));
  fillRect(ctx, { x: W - 140, y: 0, w: 140, h: H }, hGradient(ctx, W - 140, W, [[0, 'rgba(10,8,5,0)'], [1, 'rgba(10,8,5,0.3)']]));
}
