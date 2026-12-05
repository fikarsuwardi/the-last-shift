/**
 * Single source for stage size, palette, fonts and flags. Scenes and UI read from here instead of
 * hard-coding numbers.
 */

const hasWindow = typeof window !== 'undefined';
const params = hasWindow ? new URLSearchParams(window.location.search) : new URLSearchParams();

/** `?debug=1`: hotspot outlines, `window.__game` and `window.__session`. */
export const DEBUG = params.has('debug');

/** The store is one wide stage in world units (see src/store/layout.ts). */
export const STAGE = { width: 2100, height: 900 } as const;

/** The title screen's exterior view, cover-fitted to the screen. */
export const TITLE_STAGE = { width: 1600, height: 900 } as const;

/** Palette from the art direction (GAME_DESIGN section 9). Also mirrored as CSS variables. */
export const COLORS = {
  interior: 0xffe9a8,
  green: 0x1f7a5c,
  night: 0x101b2d,
  rain: 0x3a5a78,
  wood: 0x8a5a3b,
  danger: 0xe5484d,
  paper: 0xf7f4ec,
  text: 0x1b1f27,
} as const;

/** The store's name: the same in every language. */
export const STORE_NAME = 'EVERGREEN 24';

/** The owner's support pages, both always linked from Settings (owner requests 2026-11-30, 2026-12-04). */
export const KOFI_URL = 'https://ko-fi.com/freebenchtools/tip/';
export const TRAKTEER_URL = 'https://trakteer.id/fikarsuwardi/tip';

export const FONT_UI = 'Inter';
export const FONT_DISPLAY = 'Special Elite';

/** Canvas pixels per CSS pixel: the device pixel ratio, capped at 2 to keep phones fast. */
export const RENDER_SCALE = hasWindow ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;

/**
 * Resolution of the painted placeholder art, in texture pixels per world unit. High enough for
 * the usual zoom on that screen, small enough to stay under mobile texture limits.
 */
export const ART_SCALE = RENDER_SCALE >= 2 ? 1.6 : 1;

export const SCENES = {
  boot: 'Boot',
  title: 'Title',
  store: 'Store',
  backroom: 'BackRoom',
} as const;

/** Core clues in the MVP (STORY_OUTLINE section 5). */
export const CORE_CLUES = 9;

/** Fade between scenes. */
export const FADE_MS = 280;

/** A press that moves more than this (CSS pixels) is a drag, not a tap. */
export const DRAG_THRESHOLD_PX = 8;

/** Arrow keys and A / D move the view this many world units per second. */
export const KEY_PAN_SPEED = 1100;

/** Moving the view to a place (navigation buttons). */
export const FOCUS_MS = 450;

/** Customers walk this many world units per second. */
export const WALK_SPEED = 340;

/** The device asks for less motion: Reduce flashing starts switched on. */
export const PREFERS_REDUCED_MOTION =
  hasWindow && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
