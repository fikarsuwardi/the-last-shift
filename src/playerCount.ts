/**
 * Player count on the title screen (asked for by the owner on 2026-12-02): "Played by 400+ people".
 * The number is rounded down (100+, 200+ ... 900+, 1,000+, 2,000+ ...) and comes from the owner's
 * report site (`GET https://laporan-game.pages.dev/api/pemain`, its own project `../laporan-game`),
 * which counts the unique devices in this game's visit log. Nothing shows below 100 players. The
 * last number is kept on this device (`tls:players`) so it shows at once and offline, and it
 * never goes down. The request only reads: nothing about the device is sent.
 */
import type { Lang } from './i18n/lang';
import { txt, type TextRef } from './i18n/text';
import { session } from './systems/session';
import { t } from './ui/text';
import { GAME_ID } from './visitLog';

export const PLAYERS_URL = `https://laporan-game.pages.dev/api/pemain?game=${GAME_ID}`;
const PLAYERS_KEY = 'tls:players';
/** The first number that shows. */
export const FIRST_SHOWN = 100;

/** A milestone from the server or the device, or 0 when it is not one (or below 100). */
export function readMilestone(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isSafeInteger(n) && n >= FIRST_SHOWN ? n : 0;
}

/** The title line for a milestone, or null below 100. */
export function playersRef(milestone: number, lang: Lang): TextRef | null {
  if (milestone < FIRST_SHOWN) return null;
  return txt('title.players', { n: milestone.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US') });
}

export function storedMilestone(): number {
  try {
    return readMilestone(localStorage.getItem(PLAYERS_KEY));
  } catch {
    return 0;
  }
}

/** The line text for the title screen ('' while there is no number to show). */
export function playersText(): string {
  const ref = playersRef(storedMilestone(), session.lang);
  return ref ? t(ref) : '';
}

let asked = false;

/**
 * Once per page load: asks for the latest number. When it is higher than the stored one, keeps it
 * and updates the line on the title screen if it is showing. Never throws.
 */
export function fetchPlayerCount(): void {
  if (asked || navigator.onLine === false) return;
  asked = true;
  void (async () => {
    try {
      const res = await fetch(PLAYERS_URL);
      if (!res.ok) return;
      const milestone = readMilestone(((await res.json()) as { tonggak?: unknown } | null)?.tonggak);
      if (milestone <= storedMilestone()) return;
      try {
        localStorage.setItem(PLAYERS_KEY, String(milestone));
      } catch {
        // Without storage the number still shows until the page closes.
      }
      const ref = playersRef(milestone, session.lang);
      if (!ref) return;
      for (const el of document.querySelectorAll<HTMLElement>('.title-players')) {
        el.textContent = t(ref);
        el.hidden = false;
      }
    } catch {
      // Only decoration: on failure the line stays as it was.
    }
  })();
}
