/**
 * Visit log (asked for by the owner on 2026-11-30). Once per page load the live game sends one
 * small record to the owner's private report (https://laporan-game.pages.dev, its own project):
 * a random id for this device, the game version, the browser, the screen and the language. The
 * report adds the approximate city and country from Cloudflare; the IP address is never stored.
 *
 * Fire and forget: the game never waits for it and failures are ignored. Nothing is sent from the
 * dev server, a local preview, a Pages preview address, with `?debug=1`, or while offline (the
 * service worker ignores it either way: it only handles GET requests to this site).
 */
import { version } from '../package.json';
import { DEBUG } from './config';

export const VISIT_ENDPOINT = 'https://laporan-game.pages.dev/api/visit';
export const LIVE_HOST = 'the-last-shift.pages.dev';
/**
 * itch.io (the owner's request, 2026-12-02): the same build also runs at
 * https://fikarsuwardi.itch.io/the-last-shift, inside an iframe on this host. The report accepts
 * it and marks those visits " itch".
 */
export const ITCH_HOST = 'html-classic.itch.zone';
export const GAME_ID = 'the-last-shift';
const DEVICE_KEY = 'tls:device';

/** High entropy User-Agent Client Hints (Chromium browsers only). */
interface Hints {
  model?: string;
  platformVersion?: string;
}

/** The parts of the browser the record reads (a plain object, so tests can pass their own). */
export interface VisitEnv {
  navigator: {
    userAgent?: string;
    platform?: string;
    language?: string;
    hardwareConcurrency?: number;
    deviceMemory?: number;
    maxTouchPoints?: number;
  };
  screen: { width?: number; height?: number };
  window: { innerWidth?: number; innerHeight?: number };
  timeZone?: string;
}

/** What gets sent: the shape `POST /api/visit` of laporan-game expects. */
export function visitPayload(env: VisitEnv, device: string, hints: Hints | null): Record<string, unknown> {
  const nav = env.navigator;
  return {
    game: GAME_ID,
    device,
    version,
    ua: nav.userAgent || null,
    model: hints?.model || null,
    osVersion: hints?.platformVersion || null,
    platform: nav.platform || null,
    lang: nav.language || null,
    tz: env.timeZone || null,
    screenW: env.screen.width ?? null,
    screenH: env.screen.height ?? null,
    windowW: env.window.innerWidth ?? null,
    windowH: env.window.innerHeight ?? null,
    touch: nav.maxTouchPoints ?? null,
    cores: nav.hardwareConcurrency ?? null,
    memoryGb: nav.deviceMemory ?? null,
  };
}

/** A random id for this device (not a fingerprint: made up once and kept in this browser). */
export function randomDeviceId(random: () => number = Math.random): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 20; i++) id += chars[Math.floor(random() * chars.length) % chars.length];
  return id;
}

/** Only the live site (or its itch.io copy) sends, and only when it can. */
export function shouldSend(host: string, online: boolean, debug: boolean, dev: boolean): boolean {
  return (host === LIVE_HOST || host === ITCH_HOST) && online && !debug && !dev;
}

/** This device's random id (`tls:device`), made once; the review form sends the same one. */
export function deviceId(): string {
  try {
    const known = localStorage.getItem(DEVICE_KEY);
    if (known && /^[a-z0-9]{20}$/.test(known)) return known;
    const id = randomDeviceId();
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return randomDeviceId();
  }
}

async function clientHints(): Promise<Hints | null> {
  const data = (navigator as Navigator & { userAgentData?: { getHighEntropyValues(h: string[]): Promise<Hints> } }).userAgentData;
  if (!data?.getHighEntropyValues) return null;
  try {
    return await Promise.race([
      data.getHighEntropyValues(['model', 'platformVersion']),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1000)),
    ]);
  } catch {
    return null;
  }
}

let sent = false;

/** Adds this open of the game to the owner's visit log, once per page load. Never throws. */
export function logVisit(): void {
  if (sent) return;
  sent = true;
  if (!shouldSend(location.hostname, navigator.onLine !== false, DEBUG, import.meta.env.DEV)) return;
  void (async () => {
    try {
      const hints = await clientHints();
      const env = { navigator, screen, window, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      const body = JSON.stringify(visitPayload(env as VisitEnv, deviceId(), hints));
      // text/plain keeps it a simple request: no preflight, nothing to wait for.
      const blob = new Blob([body], { type: 'text/plain' });
      if (!navigator.sendBeacon?.(VISIT_ENDPOINT, blob)) {
        await fetch(VISIT_ENDPOINT, { method: 'POST', body: blob, mode: 'no-cors', keepalive: true });
      }
    } catch {
      // The log is optional.
    }
  })();
}
