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

/** A soft round glow (light pools, lamp halos). */
export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: number, scaleY = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, scaleY);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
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
