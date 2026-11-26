import Phaser from 'phaser';
import { RENDER_SCALE } from './config';

/**
 * Keeps the canvas exactly the size of its parent (#stage), rendered at RENDER_SCALE for sharp
 * art on high-DPI screens. The stage changes size when the HUD shows or hides, when the window
 * resizes and when a phone rotates; scenes get Phaser's resize event and lay out again.
 */
export function attachDisplay(game: Phaser.Game, parent: HTMLElement): void {
  let lastW = 0;
  let lastH = 0;
  const apply = (): void => {
    const w = Math.max(1, Math.round(parent.clientWidth));
    const h = Math.max(1, Math.round(parent.clientHeight));
    if (w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;
    game.scale.resize(Math.round(w * RENDER_SCALE), Math.round(h * RENDER_SCALE));
    const canvas = game.canvas;
    if (canvas) {
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    game.scale.refresh();
  };
  const start = (): void => {
    new ResizeObserver(apply).observe(parent);
    window.addEventListener('orientationchange', apply);
    apply();
  };
  if (game.isBooted) start();
  else game.events.once(Phaser.Core.Events.READY, start);
}
