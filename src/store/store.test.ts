import { describe, expect, it } from 'vitest';
import { STAGE } from '../config';
import { LANGS } from '../i18n/lang';
import { tr } from '../i18n/text';
import { clampCenterX, coverZoom, fitStage } from './camera';
import { HOTSPOTS, LOCATIONS, LOCATION_IDS, hotspotById, nearestLocation } from './hotspots';

describe('stage fit', () => {
  it('shows the whole store on a desktop screen', () => {
    // 1280 x 600 CSS pixels of stage at 2x.
    const fit = fitStage(2560, 1200, STAGE.width, STAGE.height);
    expect(fit.pannable).toBe(false);
    expect(fit.visibleWidth).toBeGreaterThanOrEqual(STAGE.width);
    expect(clampCenterX(fit, 0)).toBe(STAGE.width / 2);
  });

  it('fills the height on a portrait phone and lets the player pan to both ends', () => {
    // 390 x 700 CSS pixels at 2x.
    const fit = fitStage(780, 1400, STAGE.width, STAGE.height);
    expect(fit.zoom).toBeCloseTo(1400 / STAGE.height);
    expect(fit.pannable).toBe(true);
    expect(clampCenterX(fit, -999)).toBeCloseTo(fit.visibleWidth / 2);
    expect(clampCenterX(fit, 99999)).toBeCloseTo(STAGE.width - fit.visibleWidth / 2);
    expect(clampCenterX(fit, 1000)).toBe(1000);
  });

  it('shrinks a store that almost fits instead of panning a few pixels', () => {
    const almost = fitStage(2000, 900, STAGE.width, STAGE.height);
    expect(almost.pannable).toBe(false);
    expect(almost.zoom).toBeCloseTo(2000 / STAGE.width);
  });

  it('covers the title screen in any shape', () => {
    expect(coverZoom(800, 450, 1600, 900)).toBeCloseTo(0.5);
    expect(coverZoom(390, 844, 1600, 900)).toBeCloseTo(844 / 900);
  });
});

describe('hotspots', () => {
  it('have unique ids, a known place and short readable text', () => {
    const ids = HOTSPOTS.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const h of HOTSPOTS) {
      expect(LOCATION_IDS).toContain(h.location);
      for (const lang of LANGS) {
        const name = tr(lang, h.name);
        const text = h.text ? tr(lang, h.text) : '';
        expect(name.length).toBeGreaterThan(0);
        expect(text.length).toBeGreaterThan(0);
        expect(text.length).toBeLessThanOrEqual(140);
        expect(`${name} ${text}`).not.toMatch(/[\u2013\u2014]/);
      }
      expect(hotspotById(h.id)).toBe(h);
    }
  });

  it('sit inside the stage and are big enough to tap', () => {
    for (const h of HOTSPOTS) {
      const { x, y, w, h: height } = h.rect;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(STAGE.width);
      expect(y + height).toBeLessThanOrEqual(STAGE.height);
      // About 44 CSS pixels on a portrait phone, where the store shows at roughly 0.75x.
      expect(Math.min(w, height)).toBeGreaterThanOrEqual(50);
    }
  });

  it('cover every place, and a camera position maps back to the nearest place', () => {
    for (const id of LOCATION_IDS) {
      expect(LOCATIONS[id].focusX).toBeGreaterThan(0);
      expect(LOCATIONS[id].focusX).toBeLessThan(STAGE.width);
      expect(nearestLocation(LOCATIONS[id].focusX)).toBe(id);
    }
  });
});
