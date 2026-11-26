/**
 * How the store stage is fitted into the canvas. Pure math, no Phaser, unit tested.
 *
 * The store is scaled to the canvas height. When the whole width then fits (desktop, landscape),
 * it is centered. When the canvas is narrower (portrait phones), the player pans sideways. When
 * the store almost fits, it is shrunk a little to fit instead of making the player pan a few
 * pixels.
 */

export interface StageFit {
  /** Canvas pixels per world unit. */
  zoom: number;
  /** True when the store is wider than the canvas and the player can pan. */
  pannable: boolean;
  /** Allowed range of the camera's center x (world units). Equal when not pannable. */
  minCenterX: number;
  maxCenterX: number;
  centerY: number;
  /** World units visible across the canvas. */
  visibleWidth: number;
}

/** Shrink to fit when width-fit is at least this share of height-fit. */
export const ALMOST_FITS = 0.85;

export function fitStage(viewW: number, viewH: number, stageW: number, stageH: number, almost = ALMOST_FITS): StageFit {
  const w = Math.max(1, viewW);
  const h = Math.max(1, viewH);
  const byHeight = h / stageH;
  const byWidth = w / stageW;
  let zoom = byHeight;
  if (byWidth < byHeight && byWidth >= byHeight * almost) zoom = byWidth;
  const visibleWidth = w / zoom;
  const pannable = visibleWidth < stageW - 0.5;
  const half = visibleWidth / 2;
  return {
    zoom,
    pannable,
    minCenterX: pannable ? half : stageW / 2,
    maxCenterX: pannable ? stageW - half : stageW / 2,
    centerY: stageH / 2,
    visibleWidth,
  };
}

/** Keeps a wanted center x inside the allowed range. */
export function clampCenterX(fit: StageFit, x: number): number {
  return Math.min(fit.maxCenterX, Math.max(fit.minCenterX, x));
}

/** Cover fit (title screen): fills the canvas, cropping the sides or the top and bottom. */
export function coverZoom(viewW: number, viewH: number, stageW: number, stageH: number): number {
  return Math.max(Math.max(1, viewW) / stageW, Math.max(1, viewH) / stageH);
}
