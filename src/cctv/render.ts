import type { Actor, Detail } from './clips';

/**
 * Draws one CCTV feed into a canvas: a rough cold-green view of the camera's area, people as
 * silhouettes, noise and scanlines, and the timestamp. Coordinates are 0 to 1 of the feed.
 */

export interface FeedFrame {
  camera: number;
  label: string;
  stamp: string;
  people: { actor: Actor; x: number; y: number }[];
  /** 0 to 1, how much static. */
  noise: number;
  recording: boolean;
  /** Top right: "REC" live, "PLAYBACK" for a recording (in the player's language). */
  mode: string;
  highlights: Detail[];
  /** 0 to 1, for a gentle pulse on highlights (constant when calm). */
  pulse: number;
}

const BG = '#0d1a20';
const LINE = 'rgba(150, 210, 200, 0.35)';
const SOLID = 'rgba(120, 180, 170, 0.22)';
const BRIGHT = 'rgba(200, 240, 225, 0.55)';

type Ctx = CanvasRenderingContext2D;

function box(ctx: Ctx, w: number, h: number, x: number, y: number, bw: number, bh: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x * w, y * h, bw * w, bh * h);
}

function floor(ctx: Ctx, w: number, h: number, horizon: number): void {
  ctx.strokeStyle = 'rgba(150, 210, 200, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const y = horizon + ((1 - horizon) * i * i) / 64;
    ctx.beginPath();
    ctx.moveTo(0, y * h);
    ctx.lineTo(w, y * h);
    ctx.stroke();
  }
  for (let i = -4; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(((i + 0.5) / 8) * w, horizon * h);
    ctx.lineTo(((i - 4) / 4) * w + w / 2, h);
    ctx.stroke();
  }
}

function drawRoom(ctx: Ctx, w: number, h: number, camera: number): void {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
  switch (camera) {
    case 0: // Entrance: the glass door and the mat, seen from above the shelves.
      floor(ctx, w, h, 0.42);
      box(ctx, w, h, 0.04, 0.08, 0.22, 0.5, 'rgba(90, 140, 160, 0.25)');
      ctx.strokeStyle = BRIGHT;
      ctx.lineWidth = Math.max(1, w / 220);
      ctx.strokeRect(0.04 * w, 0.08 * h, 0.22 * w, 0.5 * h);
      box(ctx, w, h, 0.06, 0.62, 0.26, 0.08, SOLID);
      box(ctx, w, h, 0.7, 0.1, 0.28, 0.36, SOLID);
      break;
    case 1: // Aisle: two shelf rows.
      floor(ctx, w, h, 0.35);
      box(ctx, w, h, 0.08, 0.1, 0.24, 0.72, SOLID);
      box(ctx, w, h, 0.62, 0.1, 0.24, 0.72, SOLID);
      for (let i = 0; i < 5; i++) {
        box(ctx, w, h, 0.08, 0.2 + i * 0.13, 0.24, 0.01, LINE);
        box(ctx, w, h, 0.62, 0.2 + i * 0.13, 0.24, 0.01, LINE);
      }
      break;
    case 2: // Counter: the register and the counter top, from behind the clerk.
      floor(ctx, w, h, 0.3);
      box(ctx, w, h, 0.1, 0.08, 0.8, 0.18, SOLID);
      box(ctx, w, h, 0.05, 0.62, 0.9, 0.12, 'rgba(150, 200, 185, 0.3)');
      box(ctx, w, h, 0.2, 0.54, 0.16, 0.1, BRIGHT);
      box(ctx, w, h, 0.42, 0.57, 0.08, 0.06, LINE);
      break;
    default: // Storage: shelves of boxes in the dark.
      floor(ctx, w, h, 0.5);
      for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 3; row++) box(ctx, w, h, 0.06 + col * 0.32, 0.12 + row * 0.2, 0.24, 0.15, 'rgba(110, 150, 140, 0.16)');
      }
      break;
  }
}

function person(ctx: Ctx, w: number, h: number, x: number, y: number, actor: Actor): void {
  const scale = 0.55 + y * 0.6;
  const bodyH = 0.3 * scale * h;
  const bodyW = 0.07 * scale * w;
  const cx = x * w;
  const feet = y * h;
  ctx.fillStyle = actor.kind === 'figure' ? 'rgba(10, 16, 18, 0.9)' : 'rgba(215, 240, 230, 0.6)';
  ctx.beginPath();
  ctx.roundRect(cx - bodyW / 2, feet - bodyH, bodyW, bodyH * 0.78, bodyW * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, feet - bodyH - bodyW * 0.32, bodyW * 0.42, 0, Math.PI * 2);
  ctx.fill();
  if (actor.umbrella) {
    ctx.strokeStyle = 'rgba(215, 240, 230, 0.6)';
    ctx.lineWidth = Math.max(1, w / 260);
    ctx.beginPath();
    ctx.moveTo(cx + bodyW * 0.6, feet - bodyH * 0.6);
    ctx.lineTo(cx + bodyW * 0.75, feet - bodyH * 0.05);
    ctx.stroke();
  }
}

function noise(ctx: Ctx, w: number, h: number, amount: number): void {
  const dots = Math.floor((w * h * amount) / 90);
  for (let i = 0; i < dots; i++) {
    const v = 120 + Math.random() * 135;
    ctx.fillStyle = `rgba(${v}, ${v + 10}, ${v}, ${0.08 + Math.random() * 0.25})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
}

export function drawFeed(ctx: Ctx, w: number, h: number, frame: FeedFrame): void {
  drawRoom(ctx, w, h, frame.camera);
  for (const p of frame.people) person(ctx, w, h, p.x, p.y, p.actor);
  for (const d of frame.highlights) {
    ctx.strokeStyle = `rgba(229, 72, 77, ${0.55 + frame.pulse * 0.45})`;
    ctx.lineWidth = Math.max(2, w / 160);
    ctx.setLineDash([Math.max(4, w / 60), Math.max(3, w / 90)]);
    ctx.strokeRect(d.x * w, d.y * h, d.w * w, d.h * h);
    ctx.setLineDash([]);
  }
  noise(ctx, w, h, frame.noise);
  // Vignette.
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Labels.
  const size = Math.max(10, Math.round(h / 14));
  ctx.font = `600 ${size}px "Special Elite", monospace`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(235, 245, 240, 0.9)';
  ctx.textAlign = 'left';
  ctx.fillText(frame.label, size * 0.6, size * 0.5);
  ctx.textAlign = 'right';
  ctx.fillStyle = frame.recording ? '#E5484D' : 'rgba(235, 245, 240, 0.9)';
  ctx.fillText(frame.mode, w - size * 0.6, size * 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(235, 245, 240, 0.9)';
  ctx.fillText(frame.stamp, size * 0.6, h - size * 0.5);
}
