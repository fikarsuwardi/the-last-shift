import type { TextKey } from '../i18n/text';
import type { Rect } from '../store/layout';

/** Small Canvas 2D helpers for the placeholder art. Coordinates are world units. */

export type Ctx = CanvasRenderingContext2D;

export function fillRect(ctx: Ctx, r: Rect, color: string | CanvasGradient): void {
  ctx.fillStyle = color;
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

export function roundRect(ctx: Ctx, r: Rect, radius: number, fill?: string | CanvasGradient, stroke?: string, lineWidth = 2): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function vGradient(ctx: Ctx, y0: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function hGradient(ctx: Ctx, x0: number, x1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** Soft round glows, painted once per color and stretched into place (much faster than a new gradient each time). */
const glowSprites = new Map<string, HTMLCanvasElement>();
const GLOW_SPRITE = 256;

function glowSprite(color: string): HTMLCanvasElement {
  let sprite = glowSprites.get(color);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = GLOW_SPRITE;
    const c = sprite.getContext('2d') as Ctx;
    const half = GLOW_SPRITE / 2;
    const g = c.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, withAlpha(color, 1));
    g.addColorStop(1, withAlpha(color, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, GLOW_SPRITE, GLOW_SPRITE);
    glowSprites.set(color, sprite);
  }
  return sprite;
}

/** A soft round glow (light pools, lamp halos). */
export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: number, scaleY = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  // Phaser's canvas pool may turn smoothing off: a stretched glow needs it on.
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(glowSprite(color), x - radius, y - radius * scaleY, radius * 2, radius * 2 * scaleY);
  ctx.restore();
}

/** A soft dark ellipse where something meets the floor. */
export function contactShadow(ctx: Ctx, x: number, y: number, w: number, alpha = 0.45, h = w * 0.08): void {
  glow(ctx, x, y, w / 2, '#140c06', alpha, (h * 2) / w);
}

/**
 * Light and shade over what is already painted inside `r`, without spilling past it (source-atop):
 * lit from the ceiling, darker toward the floor, and one side turned away from the light.
 */
export function shadeOver(ctx: Ctx, r: Rect, top = 0.1, bottom = 0.22, side = 0.12, darkSide: 'left' | 'right' = 'left'): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  fillRect(ctx, r, vGradient(ctx, r.y, r.y + r.h, [[0, `rgba(255,250,235,${top})`], [0.45, 'rgba(255,250,235,0)'], [1, `rgba(10,8,20,${bottom})`]]));
  const from = darkSide === 'left' ? r.x : r.x + r.w;
  const to = darkSide === 'left' ? r.x + r.w * 0.45 : r.x + r.w * 0.55;
  fillRect(ctx, r, hGradient(ctx, from, to, [[0, `rgba(10,8,20,${side})`], [1, 'rgba(10,8,20,0)']]));
  ctx.restore();
}

/**
 * A soft shadow cast on the wall behind a standing object (lit from the ceiling, so it falls a
 * little downward). Paint it first, then the object over it: the shape itself is covered.
 */
export function castShadow(ctx: Ctx, r: Rect, radius: number, blur = 30, alpha = 0.35, dx = 0, dy = 10): void {
  ctx.save();
  const k = ctx.getTransform().a;
  ctx.shadowColor = `rgba(15,10,5,${alpha})`;
  ctx.shadowBlur = blur * k;
  ctx.shadowOffsetX = dx * k;
  ctx.shadowOffsetY = dy * k;
  roundRect(ctx, r, radius, '#1a140c');
  ctx.restore();
}

/** Fine speckles (concrete, worn paint), always the same for the same seed. */
export function speckle(ctx: Ctx, r: Rect, seed: number, count: number, color: string, size = 2): void {
  const rand = seeded(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) ctx.fillRect(r.x + rand() * r.w, r.y + rand() * r.h, size * (0.5 + rand()), size * (0.5 + rand()));
}

/** "#rrggbb" plus alpha into an rgba() string. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'center',
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/**
 * Text that must fit a sign: drawn at `size` px, or smaller until it is no wider than `maxWidth`
 * (translated signs are often longer than the English ones).
 */
export function fitText(ctx: Ctx, value: string, x: number, y: number, maxWidth: number, weight: number, size: number, family: string, color: string): void {
  let px = size;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > 6 && ctx.measureText(value).width > maxWidth) {
    px -= 0.5;
    ctx.font = `${weight} ${px}px ${family}`;
  }
  text(ctx, value, x, y, ctx.font, color);
}

/** Words painted into the art (signs), looked up in the player's language. */
export type Words = (key: TextKey) => string;

/** Deterministic pseudo random numbers, so the placeholder art looks the same every load. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
