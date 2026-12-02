import { COLORS, FONT_DISPLAY, FONT_UI } from '../config';
import { BACKROOM_STAGE, BR, BR_CLOCK } from '../store/backroom';
import { FLOOR_Y } from '../store/layout';
import type { Rect } from '../store/layout';
import { castShadow, contactShadow, fillRect, fitText, glow, hGradient, roundRect, seeded, shadeOver, speckle, text, vGradient, type Ctx, type Words } from './paint';

/**
 * Placeholder art for the back room: one buzzing tube, painted block walls, a concrete floor,
 * lockers, the shift log, key hooks, a clock stopped at 3:58, the schedule board, a desk, a mop,
 * and an old back door half hidden behind the stock boxes.
 * Cooler and dimmer than the store so it reads as "behind the scenes": the only warm light comes
 * through the door back to the store and from the old computer.
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
const W = BACKROOM_STAGE.width;
const H = BACKROOM_STAGE.height;
const CEILING = 60;
const TUBE_X = 700;

export function paintBackroom(ctx: Ctx, words: Words): void {
  const paper = hex(COLORS.paper);
  const ink = hex(COLORS.text);
  paintRoom(ctx);
  paintExitDoor(ctx, words, paper, ink);
  paintLockers(ctx, paper, ink);
  paintShiftLog(ctx, paper);
  paintKeyHooks(ctx, words, paper, ink);
  paintClock(ctx, ink);
  paintSchedule(ctx, paper);
  paintDesk(ctx, paper);
  paintBackDoor(ctx);
  paintMop(ctx);
  paintBoxes(ctx);
  // The corners fall into shade, far from the one tube.
  fillRect(ctx, { x: 0, y: 0, w: W, h: H }, hGradient(ctx, 0, W, [[0, 'rgba(12,14,20,0.32)'], [0.3, 'rgba(12,14,20,0)'], [0.7, 'rgba(12,14,20,0)'], [1, 'rgba(12,14,20,0.4)']]));
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, vGradient(ctx, FLOOR_Y, H, [[0, 'rgba(12,14,20,0)'], [1, 'rgba(12,14,20,0.35)']]));
}

function paintRoom(ctx: Ctx): void {
  // Painted concrete blocks, a cool grey green.
  fillRect(ctx, { x: 0, y: CEILING, w: W, h: FLOOR_Y - CEILING }, vGradient(ctx, CEILING, FLOOR_Y, [[0, '#a9a88f'], [0.6, '#9a9880'], [1, '#848269']]));
  const blockH = 40;
  for (let row = 0, y = CEILING; y < FLOOR_Y; y += blockH, row++) {
    fillRect(ctx, { x: 0, y, w: W, h: 2 }, 'rgba(50,52,40,0.22)');
    fillRect(ctx, { x: 0, y: y + 2, w: W, h: 1 }, 'rgba(255,255,240,0.06)');
    for (let x = row % 2 === 0 ? 0 : 40; x < W; x += 80) fillRect(ctx, { x, y, w: 2, h: blockH }, 'rgba(50,52,40,0.18)');
  }
  speckle(ctx, { x: 0, y: CEILING, w: W, h: FLOOR_Y - CEILING }, 3, 1400, 'rgba(40,40,30,0.07)', 3);
  // A water stain running down from the ceiling.
  glow(ctx, 1010, CEILING + 40, 90, '#6f6a4a', 0.22, 1.6);
  // The tube's light on the wall.
  glow(ctx, TUBE_X, CEILING + 10, 560, '#eef5df', 0.42, 0.9);
  glow(ctx, TUBE_X, CEILING + 10, 260, '#f6fbe9', 0.3, 0.8);
  // Ceiling, with a pipe and a conduit.
  fillRect(ctx, { x: 0, y: 0, w: W, h: CEILING }, vGradient(ctx, 0, CEILING, [[0, '#6c6a58'], [1, '#858270']]));
  roundRect(ctx, { x: 0, y: 12, w: W, h: 14 }, 7, vGradient(ctx, 12, 26, [[0, '#a3a69f'], [0.5, '#7d817b'], [1, '#5a5d58']]));
  for (let x = 120; x < W; x += 300) fillRect(ctx, { x, y: 10, w: 10, h: 18 }, '#5a5d58');
  fillRect(ctx, { x: 1144, y: 26, w: 8, h: FLOOR_Y - 26 }, hGradient(ctx, 1144, 1152, [[0, '#8f928c'], [1, '#5a5d58']]));
  fillRect(ctx, { x: 0, y: CEILING - 4, w: W, h: 4 }, 'rgba(20,20,15,0.3)');
  // The tube: one end has gone grey.
  glow(ctx, TUBE_X, 41, 300, '#eaf6e0', 0.45, 0.35);
  roundRect(ctx, { x: TUBE_X - 150, y: 30, w: 300, h: 22 }, 5, '#c4c6b8', '#8f9184', 2);
  roundRect(ctx, { x: TUBE_X - 140, y: 36, w: 280, h: 10 }, 5, hGradient(ctx, TUBE_X - 140, TUBE_X + 140, [[0, '#8d9188'], [0.12, '#f2faee'], [1, '#f7fdf3']]));
  glow(ctx, TUBE_X + 20, 41, 140, '#ffffff', 0.5, 0.2);
  // Skirting.
  fillRect(ctx, { x: 0, y: FLOOR_Y - 16, w: W, h: 16 }, vGradient(ctx, FLOOR_Y - 16, FLOOR_Y, [[0, '#6c6c5a'], [1, '#55554a']]));
  fillRect(ctx, { x: 0, y: FLOOR_Y - 16, w: W, h: 2 }, 'rgba(255,255,240,0.15)');

  // Concrete floor: speckled, a few stains, saw cuts in perspective.
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, vGradient(ctx, FLOOR_Y, H, [[0, '#8e8c82'], [1, '#6a6961']]));
  speckle(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, 13, 1800, 'rgba(40,38,32,0.12)', 3);
  speckle(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, 17, 600, 'rgba(255,255,245,0.08)', 2);
  for (const [x, y, r] of [[300, 760, 70], [880, 820, 110], [1150, 700, 60]]) glow(ctx, x, y, r, '#3e3a30', 0.18, 0.35);
  ctx.save();
  ctx.strokeStyle = 'rgba(30,30,25,0.3)';
  ctx.lineWidth = 2;
  const vpX = W / 2;
  const vpY = FLOOR_Y - 1400;
  for (let x0 = -520; x0 <= W + 520; x0 += 260) {
    ctx.beginPath();
    ctx.moveTo(x0, FLOOR_Y);
    ctx.lineTo(vpX + (x0 - vpX) * ((H - vpY) / (FLOOR_Y - vpY)), H);
    ctx.stroke();
  }
  for (const y of [FLOOR_Y + 90, FLOOR_Y + 210]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
  // The tube's sheen on the floor.
  glow(ctx, TUBE_X, FLOOR_Y + 10, 360, '#eef5df', 0.16, 0.5);
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: 10 }, vGradient(ctx, FLOOR_Y, FLOOR_Y + 10, [[0, 'rgba(20,20,15,0.35)'], [1, 'rgba(20,20,15,0)']]));
}

function paintExitDoor(ctx: Ctx, words: Words, paper: string, ink: string): void {
  const d = BR.exitDoor;
  const interior = hex(COLORS.interior);
  // Warm store light under the door and across the floor.
  glow(ctx, d.x + d.w / 2, FLOOR_Y + 4, 190, interior, 0.3, 0.45);
  contactShadow(ctx, d.x + d.w / 2, FLOOR_Y, d.w * 1.4, 0.3, 8);
  fillRect(ctx, { x: d.x - 8, y: d.y - 8, w: d.w + 16, h: d.h + 8 }, vGradient(ctx, d.y, FLOOR_Y, [[0, '#5d5a4c'], [1, '#45433a']]));
  fillRect(ctx, d, vGradient(ctx, d.y, d.y + d.h, [[0, '#62786e'], [1, '#4b5f56']]));
  // Window: the lit store beyond, in wired glass.
  const win = { x: d.x + 30, y: d.y + 40, w: d.w - 60, h: 90 };
  glow(ctx, win.x + win.w / 2, win.y + win.h / 2, 110, interior, 0.25, 0.9);
  roundRect(ctx, win, 4, vGradient(ctx, win.y, win.y + win.h, [[0, '#fff3c9'], [1, interior]]), '#33443d', 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120,110,80,0.35)';
  ctx.lineWidth = 1;
  for (let i = -win.h; i < win.w; i += 12) {
    ctx.beginPath();
    ctx.moveTo(win.x + i, win.y);
    ctx.lineTo(win.x + i + win.h, win.y + win.h);
    ctx.moveTo(win.x + i + win.h, win.y);
    ctx.lineTo(win.x + i, win.y + win.h);
    ctx.stroke();
  }
  ctx.restore();
  // Handle, kick plate, hinges.
  roundRect(ctx, { x: d.x + d.w - 26, y: d.y + 178, w: 12, h: 34 }, 3, hGradient(ctx, d.x + d.w - 26, d.x + d.w - 14, [[0, '#eef1f2'], [1, '#8f989d']]));
  fillRect(ctx, { x: d.x + 6, y: d.y + d.h - 50, w: d.w - 12, h: 46 }, vGradient(ctx, d.y + d.h - 50, d.y + d.h - 4, [[0, '#a8afb2'], [1, '#6e7579']]));
  for (const hy of [d.y + 40, d.y + d.h - 80]) fillRect(ctx, { x: d.x - 2, y: hy, w: 6, h: 26 }, '#8a8f88');
  fillRect(ctx, { x: d.x + 4, y: FLOOR_Y - 4, w: d.w - 8, h: 4 }, 'rgba(255,233,168,0.95)');
  shadeOver(ctx, d, 0.06, 0.25, 0.12, 'left');
  castShadow(ctx, { x: d.x + 20, y: d.y + 150, w: d.w - 40, h: 22 }, 4, 6, 0.3, 0, 2);
  roundRect(ctx, { x: d.x + 20, y: d.y + 150, w: d.w - 40, h: 22 }, 4, paper);
  fitText(ctx, words('sign.toStore'), d.x + d.w / 2, d.y + 161, d.w - 48, 700, 12, FONT_UI, ink);
}

function paintLockers(ctx: Ctx, paper: string, ink: string): void {
  const l = BR.locker;
  castShadow(ctx, { x: l.x, y: l.y, w: l.w - 4, h: l.h }, 4, 34, 0.45, 6, 8);
  contactShadow(ctx, l.x + l.w / 2, l.y + l.h, l.w * 1.3, 0.5, 12);
  for (let i = 0; i < 2; i++) {
    const x = l.x + i * (l.w / 2);
    const door: Rect = { x, y: l.y, w: l.w / 2 - 4, h: l.h };
    roundRect(ctx, door, 4, hGradient(ctx, x, x + door.w, [[0, '#9aa4aa'], [0.5, '#8a949a'], [1, '#737d83']]), '#59626a', 3);
    // Vents, number plate, handle, a dent.
    for (let v = 0; v < 4; v++) {
      fillRect(ctx, { x: x + 18, y: l.y + 24 + v * 10, w: door.w - 36, h: 4 }, '#4d555c');
      fillRect(ctx, { x: x + 18, y: l.y + 28 + v * 10, w: door.w - 36, h: 1 }, 'rgba(255,255,255,0.25)');
    }
    roundRect(ctx, { x: x + door.w / 2 - 10, y: l.y + 120, w: 20, h: 12 }, 2, '#c9ccc4');
    text(ctx, String(i + 7), x + door.w / 2, l.y + 126, `700 8px ${FONT_UI}`, '#4d555c');
    roundRect(ctx, { x: x + door.w - 20, y: l.y + 186, w: 8, h: 40 }, 3, hGradient(ctx, x + door.w - 20, x + door.w - 12, [[0, '#eef1f2'], [1, '#8f989d']]));
    fillRect(ctx, { x: x + 4, y: l.y + l.h - 18, w: door.w - 8, h: 14 }, 'rgba(20,24,28,0.25)');
    shadeOver(ctx, door, 0.1, 0.3, 0.1, 'right');
  }
  glow(ctx, l.x + 50, l.y + 300, 18, '#ffffff', 0.12, 0.6);
  castShadow(ctx, { x: l.x + 14, y: l.y + 80, w: 52, h: 20 }, 3, 4, 0.3, 0, 1);
  roundRect(ctx, { x: l.x + 14, y: l.y + 80, w: 52, h: 20 }, 3, paper);
  text(ctx, 'SAM', l.x + 40, l.y + 90, `400 13px ${FONT_DISPLAY}`, ink);
}

function paintShiftLog(ctx: Ctx, paper: string): void {
  const s = BR.shiftLog;
  // A nail, the clipboard hanging from it, a pen on a string.
  castShadow(ctx, s, 4, 14, 0.4, 4, 6);
  roundRect(ctx, s, 4, vGradient(ctx, s.y, s.y + s.h, [[0, '#966443'], [1, '#774a2f']]), '#5f3a24', 2);
  fillRect(ctx, { x: s.x + 8, y: s.y + 16, w: s.w - 16, h: s.h - 24 }, paper);
  fillRect(ctx, { x: s.x + 10, y: s.y + s.h - 12, w: s.w - 20, h: 3 }, '#d9d3c3');
  roundRect(ctx, { x: s.x + s.w / 2 - 16, y: s.y - 4, w: 32, h: 14 }, 3, vGradient(ctx, s.y - 4, s.y + 10, [[0, '#dde2e5'], [1, '#8f989d']]));
  for (let r = 0; r < 6; r++) {
    fillRect(ctx, { x: s.x + 14, y: s.y + 30 + r * 14, w: 18, h: 3 }, '#8d877b');
    fillRect(ctx, { x: s.x + 36, y: s.y + 30 + r * 14, w: s.w - 50 - (r % 2) * 12, h: 3 }, '#a39d90');
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(40,36,30,0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(s.x + s.w - 6, s.y + 4);
  ctx.quadraticCurveTo(s.x + s.w + 16, s.y + 60, s.x + s.w + 6, s.y + 100);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(s.x + s.w + 6, s.y + 100);
  ctx.rotate(0.2);
  roundRect(ctx, { x: -3, y: 0, w: 6, h: 34 }, 2, '#2f5d8a');
  fillRect(ctx, { x: -3, y: 28, w: 6, h: 6 }, '#d9d3c3');
  ctx.restore();
  shadeOver(ctx, s, 0.06, 0.18, 0.08, 'right');
}

function paintKeyHooks(ctx: Ctx, words: Words, paper: string, ink: string): void {
  const k = BR.keyHooks;
  castShadow(ctx, k, 4, 14, 0.4, 3, 5);
  roundRect(ctx, k, 4, vGradient(ctx, k.y, k.y + k.h, [[0, '#a3734b'], [1, '#845a3a']]), '#6a472e', 2);
  for (let i = 0; i < 4; i++) {
    const hx = k.x + 16 + i * 26;
    fillRect(ctx, { x: hx, y: k.y + 12, w: 4, h: 14 }, hGradient(ctx, hx, hx + 4, [[0, '#e6eaec'], [1, '#8f989d']]));
    if (i === 3) continue; // The storage key is gone.
    // A brass key on a ring.
    ctx.beginPath();
    ctx.arc(hx + 2, k.y + 28, 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#b9bfc3';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx + 2, k.y + 36, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a24a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 2, k.y + 36, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#6a472e';
    ctx.fill();
    fillRect(ctx, { x: hx, y: k.y + 41, w: 4, h: 10 }, '#c9a24a');
    fillRect(ctx, { x: hx + 4, y: k.y + 45, w: 3, h: 2 }, '#c9a24a');
    fillRect(ctx, { x: hx + 4, y: k.y + 49, w: 2, h: 2 }, '#c9a24a');
    fillRect(ctx, { x: hx, y: k.y + 41, w: 1.5, h: 10 }, 'rgba(255,240,190,0.5)');
  }
  fillRect(ctx, { x: k.x + 6, y: k.y + 54, w: k.w - 12, h: 12 }, paper);
  fitText(ctx, words('sign.hooks'), k.x + k.w / 2, k.y + 60, k.w - 14, 600, 7, FONT_UI, ink);
}

function paintClock(ctx: Ctx, ink: string): void {
  // The clock, stopped at 3:58.
  const c = BR_CLOCK;
  castShadow(ctx, { x: c.x - c.r - 6, y: c.y - c.r - 6, w: (c.r + 6) * 2, h: (c.r + 6) * 2 }, c.r + 6, 16, 0.4, 3, 6);
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2);
  ctx.fillStyle = vGradient(ctx, c.y - c.r, c.y + c.r, [[0, '#3a4048'], [1, '#1c2026']]);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = vGradient(ctx, c.y - c.r, c.y + c.r, [[0, '#f1ecdd'], [1, '#d6d0bf']]);
  ctx.fill();
  const hand = (angle: number, length: number, width: number, color: string): void => {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.sin(angle) * length, c.y - Math.cos(angle) * length);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.sin(a) * (c.r - 4), c.y - Math.cos(a) * (c.r - 4));
    ctx.lineTo(c.x + Math.sin(a) * (c.r - (i % 3 === 0 ? 12 : 9)), c.y - Math.cos(a) * (c.r - (i % 3 === 0 ? 12 : 9)));
    ctx.strokeStyle = ink;
    ctx.lineWidth = i % 3 === 0 ? 3 : 2;
    ctx.stroke();
  }
  hand(((3 + 58 / 60) / 12) * Math.PI * 2, c.r * 0.5, 5, ink);
  hand((58 / 60) * Math.PI * 2, c.r * 0.8, 3, ink);
  hand((12 / 60) * Math.PI * 2, c.r * 0.85, 1.5, hex(COLORS.danger));
  ctx.beginPath();
  ctx.arc(c.x, c.y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
  // A crack and the glare on the glass.
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(c.x + c.r * 0.2, c.y - c.r);
  ctx.lineTo(c.x + c.r * 0.35, c.y - c.r * 0.45);
  ctx.lineTo(c.x + c.r * 0.25, c.y - c.r * 0.1);
  ctx.lineTo(c.x + c.r * 0.5, c.y + c.r * 0.3);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(c.x - c.r * 0.35, c.y - c.r * 0.45, c.r * 0.55, c.r * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintSchedule(ctx: Ctx, paper: string): void {
  const b = BR.schedule;
  const green = hex(COLORS.green);
  castShadow(ctx, b, 4, 18, 0.4, 4, 6);
  roundRect(ctx, b, 4, '#7a5a3c');
  // Cork.
  const cork = { x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 12 };
  fillRect(ctx, cork, '#b98a5c');
  speckle(ctx, cork, 29, 500, 'rgba(90,55,25,0.3)', 2);
  speckle(ctx, cork, 31, 200, 'rgba(240,200,150,0.25)', 2);
  // The rota, two notes and an old flyer, a little crooked.
  const pinned = (r: Rect, color: string, angle: number): void => {
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.rotate(angle);
    castShadow(ctx, { x: -r.w / 2, y: -r.h / 2, w: r.w, h: r.h }, 1, 6, 0.35, 2, 3);
    fillRect(ctx, { x: -r.w / 2, y: -r.h / 2, w: r.w, h: r.h }, color);
    ctx.restore();
  };
  pinned({ x: b.x + 14, y: b.y + 14, w: 88, h: 112 }, paper, -0.01);
  fillRect(ctx, { x: b.x + 20, y: b.y + 22, w: 76, h: 10 }, '#d9d3c3');
  for (let r = 0; r < 6; r++) {
    fillRect(ctx, { x: b.x + 22, y: b.y + 40 + r * 13, w: 20, h: 3 }, '#8d877b');
    fillRect(ctx, { x: b.x + 46, y: b.y + 40 + r * 13, w: 44, h: 3 }, '#a39d90');
  }
  pinned({ x: b.x + 112, y: b.y + 22, w: 54, h: 40 }, '#f6e9a0', 0.05);
  pinned({ x: b.x + 112, y: b.y + 72, w: 54, h: 50 }, '#c4ddd2', -0.04);
  for (const [px, py] of [[b.x + 58, b.y + 18], [b.x + 139, b.y + 25], [b.x + 139, b.y + 76]]) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = green;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1, py - 1, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fill();
  }
  shadeOver(ctx, b, 0.06, 0.2, 0.06, 'right');
}

function paintDesk(ctx: Ctx, paper: string): void {
  const t = BR.desk;
  const green = hex(COLORS.green);
  // The old monitor's green glow on the wall.
  glow(ctx, t.x + 100, t.y - 10, 170, '#7fe0b4', 0.16, 0.8);
  contactShadow(ctx, t.x + t.w / 2, t.y + t.h, t.w * 1.15, 0.5, 18);
  // Legs, a drawer, the top with a lit edge.
  for (const lx of [t.x + 14, t.x + t.w - 32]) fillRect(ctx, { x: lx, y: t.y + 82, w: 18, h: t.h - 82 }, hGradient(ctx, lx, lx + 18, [[0, '#7f5638'], [1, '#5c3c26']]));
  fillRect(ctx, { x: t.x + 14, y: t.y + t.h - 50, w: t.w - 28, h: 6 }, '#5c3c26');
  fillRect(ctx, { x: t.x + t.w - 150, y: t.y + 82, w: 118, h: 46 }, vGradient(ctx, t.y + 82, t.y + 128, [[0, '#8f6141'], [1, '#6e4a30']]));
  fillRect(ctx, { x: t.x + t.w - 104, y: t.y + 100, w: 26, h: 5 }, '#c9cfd3');
  fillRect(ctx, { x: t.x, y: t.y + 60, w: t.w, h: 22 }, vGradient(ctx, t.y + 60, t.y + 82, [[0, '#ad7b52'], [1, '#86593a']]));
  fillRect(ctx, { x: t.x, y: t.y + 60, w: t.w, h: 2 }, 'rgba(255,235,200,0.45)');
  // Old computer: a beige box with a curved green screen.
  castShadow(ctx, { x: t.x + 40, y: t.y - 30, w: 120, h: 90 }, 6, 16, 0.35, 4, 4);
  roundRect(ctx, { x: t.x + 40, y: t.y - 30, w: 120, h: 90 }, 6, vGradient(ctx, t.y - 30, t.y + 60, [[0, '#ddd6c6'], [1, '#b6ae9b']]), '#9d9581', 2);
  roundRect(ctx, { x: t.x + 52, y: t.y - 20, w: 96, h: 64 }, 6, '#10241d');
  glow(ctx, t.x + 100, t.y + 12, 46, '#7fe0b4', 0.25, 0.7);
  text(ctx, 'STOCK v2', t.x + 100, t.y + 6, `400 13px ${FONT_DISPLAY}`, '#86ecbf');
  fillRect(ctx, { x: t.x + 70, y: t.y + 24, w: 10, h: 3 }, '#86ecbf');
  for (let sy = t.y - 18; sy < t.y + 42; sy += 3) fillRect(ctx, { x: t.x + 54, y: sy, w: 92, h: 1 }, 'rgba(0,0,0,0.25)');
  fillRect(ctx, { x: t.x + 56, y: t.y - 16, w: 30, h: 4 }, 'rgba(255,255,255,0.12)');
  glow(ctx, t.x + 146, t.y + 50, 4, '#7fe0b4', 0.9);
  // Keyboard.
  roundRect(ctx, { x: t.x + 56, y: t.y + 52, w: 110, h: 10 }, 2, '#cbc4b2', '#a39b87', 1);
  // Mug.
  roundRect(ctx, { x: t.x + 190, y: t.y + 30, w: 26, h: 30 }, 4, hGradient(ctx, t.x + 190, t.x + 216, [[0, '#f4eee0'], [1, '#bdb5a2']]), '#a8a08c', 1.5);
  ctx.beginPath();
  ctx.arc(t.x + 218, t.y + 44, 7, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = '#bdb5a2';
  ctx.lineWidth = 3;
  ctx.stroke();
  fillRect(ctx, { x: t.x + 192, y: t.y + 32, w: 22, h: 4 }, '#4a3020');
  // First aid box.
  castShadow(ctx, { x: t.x + 240, y: t.y + 18, w: 80, h: 42 }, 4, 10, 0.3, 3, 3);
  roundRect(ctx, { x: t.x + 240, y: t.y + 18, w: 80, h: 42 }, 4, vGradient(ctx, t.y + 18, t.y + 60, [[0, paper], [1, '#d6cfbf']]), '#b8b09c');
  fillRect(ctx, { x: t.x + 274, y: t.y + 24, w: 12, h: 30 }, green);
  fillRect(ctx, { x: t.x + 262, y: t.y + 33, w: 36, h: 12 }, green);
  fillRect(ctx, { x: t.x + 240, y: t.y + 28, w: 80, h: 2 }, 'rgba(0,0,0,0.12)');
}

function paintMop(ctx: Ctx): void {
  const m = BR.mop;
  const bucket = { x: m.x + 6, y: m.y + m.h - 90, w: 84, h: 90 };
  contactShadow(ctx, m.x + m.w / 2, m.y + m.h, m.w * 1.4, 0.5, 10);
  // A wet patch under the bucket.
  glow(ctx, m.x + m.w / 2 - 20, m.y + m.h + 14, 90, '#cfd8d4', 0.18, 0.25);
  // Handle leaning on the wall.
  ctx.save();
  ctx.translate(m.x + 50, m.y + m.h - 70);
  ctx.rotate(-0.06);
  fillRect(ctx, { x: -4, y: -(m.h - 70), w: 7, h: m.h - 60 }, hGradient(ctx, -4, 3, [[0, '#c9ac7a'], [1, '#8f7448']]));
  ctx.restore();
  // Bucket with a wringer.
  ctx.beginPath();
  ctx.moveTo(bucket.x, bucket.y + 10);
  ctx.lineTo(bucket.x + bucket.w, bucket.y + 10);
  ctx.lineTo(bucket.x + bucket.w - 8, bucket.y + bucket.h);
  ctx.lineTo(bucket.x + 8, bucket.y + bucket.h);
  ctx.closePath();
  ctx.fillStyle = hGradient(ctx, bucket.x, bucket.x + bucket.w, [[0, '#f0cf52'], [0.6, '#d9b02c'], [1, '#a9861a']]);
  ctx.fill();
  roundRect(ctx, { x: bucket.x - 3, y: bucket.y + 6, w: bucket.w + 6, h: 8 }, 3, '#c29e22');
  fillRect(ctx, { x: bucket.x + 10, y: bucket.y + 30, w: bucket.w - 20, h: 3 }, 'rgba(0,0,0,0.12)');
  fillRect(ctx, { x: bucket.x + 12, y: bucket.y + 60, w: bucket.w - 24, h: 3 }, 'rgba(0,0,0,0.12)');
  roundRect(ctx, { x: m.x + 26, y: bucket.y - 22, w: 44, h: 28 }, 4, vGradient(ctx, bucket.y - 22, bucket.y + 6, [[0, '#e6e1d2'], [1, '#aca694']]), '#8f8a7a', 1.5);
  // The mop head squeezed in the wringer, strands hanging over its front.
  roundRect(ctx, { x: m.x + 30, y: bucket.y - 16, w: 38, h: 14 }, 6, '#cfc9b8');
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const sx = m.x + 31 + i * 4.5;
    ctx.strokeStyle = i % 2 === 0 ? '#ddd8c9' : '#b9b3a2';
    ctx.beginPath();
    ctx.moveTo(sx, bucket.y - 8);
    ctx.quadraticCurveTo(sx + (i - 4) * 1.5, bucket.y + 6, sx + (i - 4) * 2.5, bucket.y + 14 + (i % 3) * 5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bucket.x, bucket.y + 10);
  ctx.lineTo(bucket.x + bucket.w, bucket.y + 10);
  ctx.lineTo(bucket.x + bucket.w - 8, bucket.y + bucket.h);
  ctx.lineTo(bucket.x + 8, bucket.y + bucket.h);
  ctx.closePath();
  ctx.clip();
  fillRect(ctx, bucket, vGradient(ctx, bucket.y, bucket.y + bucket.h, [[0, 'rgba(255,255,240,0.15)'], [1, 'rgba(10,10,10,0.25)']]));
  ctx.restore();
}

/**
 * The back door to the alley: grey steel, a small wired window onto the dark, a green sign with
 * an arrow (no words) above it. The stock boxes are stacked in front of it, so only the top shows.
 */
function paintBackDoor(ctx: Ctx): void {
  const d = BR.backDoor;
  fillRect(ctx, { x: d.x - 8, y: d.y - 8, w: d.w + 16, h: d.h + 8 }, vGradient(ctx, d.y, FLOOR_Y, [[0, '#55564c'], [1, '#3f4038']]));
  fillRect(ctx, d, vGradient(ctx, d.y, d.y + d.h, [[0, '#6c726f'], [1, '#4d5250']]));
  // Recessed panels, and dust nobody has wiped.
  for (const py of [d.y + 18, d.y + 190]) roundRect(ctx, { x: d.x + 14, y: py, w: d.w - 28, h: 140 }, 3, undefined, 'rgba(20,24,22,0.25)', 2);
  speckle(ctx, d, 51, 160, 'rgba(30,30,24,0.1)', 2);
  // The window: the night outside, through wired glass.
  const win = { x: d.x + d.w / 2 - 26, y: d.y + 32, w: 52, h: 66 };
  roundRect(ctx, win, 3, vGradient(ctx, win.y, win.y + win.h, [[0, '#1b2534'], [1, '#2b3a4f']]), '#2f3532', 4);
  glow(ctx, win.x + win.w * 0.7, win.y + 14, 26, '#9fb6d6', 0.25, 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(150,160,170,0.25)';
  ctx.lineWidth = 1;
  for (let i = -win.h; i < win.w; i += 11) {
    ctx.beginPath();
    ctx.moveTo(win.x + i, win.y);
    ctx.lineTo(win.x + i + win.h, win.y + win.h);
    ctx.moveTo(win.x + i + win.h, win.y);
    ctx.lineTo(win.x + i, win.y + win.h);
    ctx.stroke();
  }
  ctx.restore();
  // The push bar and hinges.
  roundRect(ctx, { x: d.x + 12, y: d.y + 168, w: d.w - 24, h: 12 }, 4, vGradient(ctx, d.y + 168, d.y + 180, [[0, '#c9cdce'], [1, '#7d8486']]));
  for (const hy of [d.y + 40, d.y + d.h - 80]) fillRect(ctx, { x: d.x + d.w - 4, y: hy, w: 6, h: 26 }, '#7f847e');
  shadeOver(ctx, d, 0.04, 0.3, 0.16, 'right');
  // The sign above: a green box with a white arrow pointing out.
  const sign = { x: d.x + d.w / 2 - 28, y: d.y - 40, w: 56, h: 24 };
  glow(ctx, sign.x + sign.w / 2, sign.y + sign.h / 2, 60, '#3fd18f', 0.22, 0.8);
  roundRect(ctx, sign, 3, vGradient(ctx, sign.y, sign.y + sign.h, [[0, '#2fa872'], [1, '#1d7a52']]), '#16583c', 1.5);
  fillRect(ctx, { x: sign.x + 12, y: sign.y + 10, w: 22, h: 4 }, 'rgba(240,255,245,0.95)');
  ctx.fillStyle = 'rgba(240,255,245,0.95)';
  ctx.beginPath();
  ctx.moveTo(sign.x + 44, sign.y + 12);
  ctx.lineTo(sign.x + 33, sign.y + 5);
  ctx.lineTo(sign.x + 33, sign.y + 19);
  ctx.closePath();
  ctx.fill();
}

/** Stock boxes stacked in the far corner, in front of the back door (scenery). */
function paintBoxes(ctx: Ctx): void {
  const rand = seeded(41);
  const stack: Rect[] = [
    { x: 1166, y: FLOOR_Y - 92, w: 118, h: 92 },
    { x: 1178, y: FLOOR_Y - 172, w: 96, h: 80 },
    { x: 1190, y: FLOOR_Y - 232, w: 76, h: 60 },
  ];
  for (const b of stack) castShadow(ctx, b, 2, 26, 0.35, -6, 6);
  contactShadow(ctx, 1225, FLOOR_Y, 180, 0.5, 12);
  for (const b of stack) {
    const tone = 0.9 + rand() * 0.15;
    fillRect(ctx, b, vGradient(ctx, b.y, b.y + b.h, [[0, `rgba(${Math.round(176 * tone)},${Math.round(138 * tone)},${Math.round(92 * tone)},1)`], [1, `rgba(${Math.round(146 * tone)},${Math.round(110 * tone)},${Math.round(70 * tone)},1)`]]));
    fillRect(ctx, { x: b.x, y: b.y + b.h / 2 - 5, w: b.w, h: 10 }, 'rgba(210,190,150,0.6)');
    fillRect(ctx, { x: b.x, y: b.y, w: b.w, h: 2 }, 'rgba(255,240,210,0.3)');
    fillRect(ctx, { x: b.x + b.w - 3, y: b.y, w: 3, h: b.h }, 'rgba(0,0,0,0.2)');
    roundRect(ctx, { x: b.x + 10, y: b.y + 10, w: 30, h: 16 }, 1, 'rgba(245,240,225,0.85)');
    fillRect(ctx, { x: b.x + 14, y: b.y + 15, w: 22, h: 2 }, 'rgba(60,50,40,0.5)');
    fillRect(ctx, { x: b.x + 14, y: b.y + 20, w: 14, h: 2 }, 'rgba(60,50,40,0.5)');
    // "This way up" arrows.
    ctx.fillStyle = 'rgba(40,30,20,0.45)';
    for (const ax of [b.x + b.w - 30, b.x + b.w - 20]) {
      ctx.beginPath();
      ctx.moveTo(ax, b.y + 12);
      ctx.lineTo(ax + 4, b.y + 18);
      ctx.lineTo(ax - 4, b.y + 18);
      ctx.fill();
      fillRect(ctx, { x: ax - 1, y: b.y + 18, w: 2, h: 7 }, 'rgba(40,30,20,0.45)');
    }
  }
}
