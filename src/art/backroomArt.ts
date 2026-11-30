import { COLORS, FONT_DISPLAY, FONT_UI } from '../config';
import { BACKROOM_STAGE, BR, BR_CLOCK } from '../store/backroom';
import { FLOOR_Y } from '../store/layout';
import { fillRect, fitText, glow, roundRect, text, vGradient, type Ctx, type Words } from './paint';

/**
 * Placeholder art for the back room: one buzzing tube, concrete floor, lockers, the shift log,
 * key hooks, a clock stopped at 3:58, the schedule board, a desk, a mop. Cooler and dimmer than
 * the store so it reads as "behind the scenes".
 */

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
const W = BACKROOM_STAGE.width;
const H = BACKROOM_STAGE.height;

export function paintBackroom(ctx: Ctx, words: Words): void {
  const paper = hex(COLORS.paper);
  const green = hex(COLORS.green);
  const ink = hex(COLORS.text);

  // Walls and ceiling.
  fillRect(ctx, { x: 0, y: 0, w: W, h: FLOOR_Y }, vGradient(ctx, 0, FLOOR_Y, [[0, '#cfc6a0'], [0.5, '#e2d6a8'], [1, '#cbbd8c']]));
  fillRect(ctx, { x: 0, y: 0, w: W, h: 60 }, '#a99f7d');
  glow(ctx, 700, 70, 420, '#f4f6e6', 0.45, 0.6);
  roundRect(ctx, { x: 560, y: 34, w: 280, h: 14 }, 7, '#fbfdf2', '#d5d7c4', 2);
  fillRect(ctx, { x: 0, y: FLOOR_Y - 16, w: W, h: 16 }, '#9c916c');
  // Concrete floor.
  fillRect(ctx, { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y }, vGradient(ctx, FLOOR_Y, H, [[0, '#a19d90'], [1, '#77746b']]));
  for (let x = 0; x < W; x += 260) fillRect(ctx, { x, y: FLOOR_Y, w: 2, h: H - FLOOR_Y }, 'rgba(0,0,0,0.12)');

  // Door back to the store, warm light through its window and under it.
  const d = BR.exitDoor;
  fillRect(ctx, { x: d.x - 8, y: d.y - 8, w: d.w + 16, h: d.h + 8 }, '#6d5a3a');
  fillRect(ctx, d, '#5f7a6f');
  roundRect(ctx, { x: d.x + 30, y: d.y + 40, w: d.w - 60, h: 90 }, 4, vGradient(ctx, d.y + 40, d.y + 130, [[0, '#fff3c9'], [1, hex(COLORS.interior)]]), '#3f5149', 4);
  fillRect(ctx, { x: d.x + d.w - 24, y: d.y + 180, w: 10, h: 30 }, '#c9cfd3');
  fillRect(ctx, { x: d.x + 4, y: FLOOR_Y - 4, w: d.w - 8, h: 4 }, 'rgba(255,233,168,0.9)');
  roundRect(ctx, { x: d.x + 20, y: d.y + 150, w: d.w - 40, h: 22 }, 4, paper);
  fitText(ctx, words('sign.toStore'), d.x + d.w / 2, d.y + 161, d.w - 48, 700, 12, FONT_UI, ink);

  // Lockers: two, yours on the left.
  const l = BR.locker;
  for (let i = 0; i < 2; i++) {
    const x = l.x + i * (l.w / 2);
    roundRect(ctx, { x, y: l.y, w: l.w / 2 - 4, h: l.h }, 4, '#8c969c', '#6b747a', 3);
    for (let v = 0; v < 4; v++) fillRect(ctx, { x: x + 18, y: l.y + 24 + v * 10, w: l.w / 2 - 40, h: 4 }, '#5f676d');
    fillRect(ctx, { x: x + l.w / 2 - 22, y: l.y + 190, w: 6, h: 36 }, '#c9cfd3');
  }
  roundRect(ctx, { x: l.x + 14, y: l.y + 80, w: 52, h: 20 }, 3, paper);
  text(ctx, 'SAM', l.x + 40, l.y + 90, `400 13px ${FONT_DISPLAY}`, ink);

  // Shift log on its clipboard.
  const s = BR.shiftLog;
  roundRect(ctx, s, 4, '#8a5a3b', '#6f452c', 2);
  fillRect(ctx, { x: s.x + 8, y: s.y + 16, w: s.w - 16, h: s.h - 24 }, paper);
  roundRect(ctx, { x: s.x + s.w / 2 - 16, y: s.y - 4, w: 32, h: 14 }, 3, '#b8bfc4');
  for (let r = 0; r < 6; r++) fillRect(ctx, { x: s.x + 14, y: s.y + 30 + r * 14, w: s.w - 28 - (r % 2) * 12, h: 3 }, '#9c968a');

  // Key hooks.
  const k = BR.keyHooks;
  roundRect(ctx, k, 4, '#9b6b45', '#7a5236', 2);
  for (let i = 0; i < 4; i++) {
    const hx = k.x + 16 + i * 26;
    fillRect(ctx, { x: hx, y: k.y + 14, w: 4, h: 14 }, '#c9cfd3');
    if (i !== 3) roundRect(ctx, { x: hx - 5, y: k.y + 28, w: 14, h: 22 }, 3, '#c9a24a');
  }
  fillRect(ctx, { x: k.x + 6, y: k.y + 54, w: k.w - 12, h: 12 }, paper);
  fitText(ctx, words('sign.hooks'), k.x + k.w / 2, k.y + 60, k.w - 14, 600, 7, FONT_UI, ink);

  // The clock, stopped at 3:58.
  const c = BR_CLOCK;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2f36';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = '#f3efe2';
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
    ctx.lineTo(c.x + Math.sin(a) * (c.r - 10), c.y - Math.cos(a) * (c.r - 10));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  hand(((3 + 58 / 60) / 12) * Math.PI * 2, c.r * 0.5, 5, ink);
  hand((58 / 60) * Math.PI * 2, c.r * 0.8, 3, ink);
  hand((12 / 60) * Math.PI * 2, c.r * 0.85, 1.5, hex(COLORS.danger));

  // Schedule board.
  const b = BR.schedule;
  roundRect(ctx, b, 4, '#b98a5c', '#8d6440', 3);
  fillRect(ctx, { x: b.x + 14, y: b.y + 14, w: 88, h: 112 }, paper);
  for (let r = 0; r < 6; r++) fillRect(ctx, { x: b.x + 22, y: b.y + 30 + r * 15, w: 70, h: 3 }, '#9c968a');
  fillRect(ctx, { x: b.x + 112, y: b.y + 22, w: 54, h: 40 }, '#fff4b0');
  fillRect(ctx, { x: b.x + 112, y: b.y + 72, w: 54, h: 50 }, '#cfe6dc');
  for (const [px, py] of [[b.x + 58, b.y + 18], [b.x + 139, b.y + 25], [b.x + 139, b.y + 76]]) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = green;
    ctx.fill();
  }

  // Desk with an old computer, a mug and the first aid box.
  const t = BR.desk;
  glow(ctx, t.x + t.w / 2, t.y + t.h, t.w * 0.6, '#3c2814', 0.4, 0.2);
  fillRect(ctx, { x: t.x, y: t.y + 60, w: t.w, h: 22 }, '#9b6b45');
  fillRect(ctx, { x: t.x + 14, y: t.y + 82, w: 18, h: t.h - 82 }, '#7a5236');
  fillRect(ctx, { x: t.x + t.w - 32, y: t.y + 82, w: 18, h: t.h - 82 }, '#7a5236');
  roundRect(ctx, { x: t.x + 40, y: t.y - 30, w: 120, h: 90 }, 6, '#d6cfbf', '#a9a291', 2);
  fillRect(ctx, { x: t.x + 52, y: t.y - 20, w: 96, h: 64 }, '#163028');
  text(ctx, 'STOCK v2', t.x + 100, t.y + 12, `400 13px ${FONT_DISPLAY}`, '#7fe0b4');
  roundRect(ctx, { x: t.x + 190, y: t.y + 30, w: 26, h: 30 }, 4, '#e9e2d0', '#b8b09c');
  roundRect(ctx, { x: t.x + 240, y: t.y + 18, w: 80, h: 42 }, 4, paper, '#c8c2b4');
  fillRect(ctx, { x: t.x + 274, y: t.y + 24, w: 12, h: 30 }, green);
  fillRect(ctx, { x: t.x + 262, y: t.y + 33, w: 36, h: 12 }, green);

  // Mop and bucket.
  const m = BR.mop;
  fillRect(ctx, { x: m.x + 44, y: m.y, w: 7, h: m.h - 60 }, '#b79a6a');
  roundRect(ctx, { x: m.x + 6, y: m.y + m.h - 90, w: 84, h: 90 }, 8, '#e8c33d', '#c29e22', 3);
  fillRect(ctx, { x: m.x + 30, y: m.y + m.h - 108, w: 36, h: 24 }, '#d8d3c4');
}
