import Phaser from 'phaser';
import { COLORS } from '../config';
import type { Rect } from '../store/layout';

interface Drop {
  area: Rect;
  x: number;
  y: number;
  len: number;
  speed: number;
}

/** Thin slanted rain streaks inside one or more rectangles (window glass, the whole sky). */
export class Rain {
  private drops: Drop[] = [];

  constructor(
    private readonly g: Phaser.GameObjects.Graphics,
    areas: readonly Rect[],
    count: number,
    private readonly alpha = 0.32,
  ) {
    const total = areas.reduce((sum, a) => sum + a.w * a.h, 0);
    for (const area of areas) {
      const n = Math.max(4, Math.round((count * area.w * area.h) / total));
      for (let i = 0; i < n; i++) this.drops.push(this.spawn(area, true));
    }
  }

  private spawn(area: Rect, anywhere: boolean): Drop {
    const len = 14 + Math.random() * 22;
    return {
      area,
      x: area.x + Math.random() * area.w,
      y: anywhere ? area.y + Math.random() * area.h : area.y - len,
      len,
      speed: 520 + Math.random() * 380,
    };
  }

  update(deltaMs: number): void {
    const dt = Math.min(deltaMs, 100) / 1000;
    const g = this.g;
    g.clear();
    g.lineStyle(1.6, COLORS.paper, this.alpha);
    g.beginPath();
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.y += d.speed * dt;
      d.x -= d.speed * dt * 0.12;
      if (d.y > d.area.y + d.area.h || d.x < d.area.x) {
        this.drops[i] = this.spawn(d.area, false);
        continue;
      }
      const top = Math.max(d.area.y, d.y - d.len);
      g.moveTo(d.x + (d.y - top) * 0.12, top);
      g.lineTo(d.x, Math.min(d.y, d.area.y + d.area.h));
    }
    g.strokePath();
  }
}
