/**
 * Player count on the title screen (asked for by the owner on 2026-12-02): "Played by 400+ people",
 * and since 1.6.2 (2026-12-07) how many times it was played too: "Played by 500+ people, 900+
 * times". The numbers are rounded down (100+, 200+ ... 900+, 1,000+, 2,000+ ...) and come from the
 * owner's report site (`GET https://laporan-game.pages.dev/api/pemain`, its own project
 * `../laporan-game`), which counts the unique devices (`tonggak`) and the visits (`main`) in this
 * game's visit log. Each number shows only from 100; with neither, the line is hidden. The last
 * numbers are kept on this device (`tls:players`, `tls:plays`) so they show at once and offline,
 * and they never go down. The request only reads: nothing about the device is sent.
 */
import type { Lang } from './i18n/lang';
import { txt, type TextRef } from './i18n/text';
import { session } from './systems/session';
import { t } from './ui/text';
import { GAME_ID } from './visitLog';

export const PLAYERS_URL = `https://laporan-game.pages.dev/api/pemain?game=${GAME_ID}`;
const PLAYERS_KEY = 'tls:players';
const PLAYS_KEY = 'tls:plays';
/** The first number that shows. */
export const FIRST_SHOWN = 100;

/** A milestone from the server or the device, or 0 when it is not one (or below 100). */
export function readMilestone(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isSafeInteger(n) && n >= FIRST_SHOWN ? n : 0;
}

/** The title line for the people and plays milestones, or null while both are below 100. */
export function playersRef(people: number, plays: number, lang: Lang): TextRef | null {
  const format = (value: number) => value.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');
  const n = people >= FIRST_SHOWN ? format(people) : '';
  const k = plays >= FIRST_SHOWN ? format(plays) : '';
  if (n && k) return txt('title.playersPlays', { n, k });
  if (n) return txt('title.players', { n });
  if (k) return txt('title.plays', { k });
  return null;
}

function stored(key: string): number {
  try {
    return readMilestone(localStorage.getItem(key));
  } catch {
    return 0;
  }
}

/** Keeps a new milestone when it is higher and returns the one that stands. */
function keep(key: string, milestone: number): number {
  const old = stored(key);
  if (milestone <= old) return old;
  try {
    localStorage.setItem(key, String(milestone));
  } catch {
    // Without storage the number still shows until the page closes.
  }
  return milestone;
}

/** The line text for the title screen ('' while there is no number to show). */
export function playersText(): string {
  const ref = playersRef(stored(PLAYERS_KEY), stored(PLAYS_KEY), session.lang);
  return ref ? t(ref) : '';
}

let asked = false;

/**
 * Once per page load: asks for the latest numbers. When one is higher than the stored one, keeps
 * it and updates the line on the title screen if it is showing. Never throws.
 */
export function fetchPlayerCount(): void {
  if (asked || navigator.onLine === false) return;
  asked = true;
  void (async () => {
    try {
      const res = await fetch(PLAYERS_URL);
      if (!res.ok) return;
      const data = (await res.json()) as { tonggak?: unknown; main?: unknown } | null;
      const oldPeople = stored(PLAYERS_KEY);
      const oldPlays = stored(PLAYS_KEY);
      const people = keep(PLAYERS_KEY, readMilestone(data?.tonggak));
      const plays = keep(PLAYS_KEY, readMilestone(data?.main));
      if (people === oldPeople && plays === oldPlays) return;
      const ref = playersRef(people, plays, session.lang);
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
