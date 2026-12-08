/**
 * Player nickname (asked for by the owner on 2026-12-08: a required nickname that must not break
 * the progress of anyone already playing). Before a run starts (New Game, Chapter 2 or Continue)
 * the game asks once for a nickname of 2 to 20 characters (the card is `src/ui/nickname.ts`); it
 * can be changed later in Settings. It is not an account: no password, nothing to log in to. The
 * name goes to the owner's private report (https://laporan-game.pages.dev, its own project) with
 * the visit log's device id, and only the owner reads it there.
 *
 * The name lives in its own key (`tls:nickname`): the run, settings and progress keys and their
 * formats are not touched, so a save from before the nickname plays on exactly as it was.
 *
 * Pure: no DOM. Requests go through the `fetch` it is given and storage through a
 * `KeyValueStore`, so the tests can pass their own.
 */
import { browserStore, type KeyValueStore } from './systems/saveData';
import { GAME_ID } from './visitLog';

export const NICKNAME_ENDPOINT = 'https://laporan-game.pages.dev/api/nama';
/** `{ v, name, sent }`: the nickname and whether the report has it. */
export const NICKNAME_KEY = 'tls:nickname';
export const NICKNAME_VERSION = 1;
/** Length in characters (an emoji counts as one), the same limits as the report. */
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;
/** A request that has not answered by then counts as failed; the next page load tries again. */
export const SEND_TIMEOUT_MS = 15000;

export interface StoredNickname {
  name: string;
  /** True once the report answered 204 for this name. */
  sent: boolean;
}

/** The body `POST /api/nama` of laporan-game expects. */
export interface NicknameBody {
  game: string;
  device: string;
  name: string;
}

/** `offline`: not sent, no connection. `busy`: the report said 429. */
export type NicknameOutcome = 'sent' | 'offline' | 'busy' | 'failed';

/**
 * What the player typed, cleaned the way the report cleans it: control characters out, runs of
 * spaces as one, trimmed, cut to `NICKNAME_MAX` characters.
 */
export function cleanNickname(raw: string): string {
  const tidy = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...tidy].slice(0, NICKNAME_MAX).join('').trim();
}

/** True for a cleaned name the report accepts. */
export function isNickname(name: string): boolean {
  const length = [...name].length;
  return length >= NICKNAME_MIN && length <= NICKNAME_MAX && cleanNickname(name) === name;
}

export function nicknameBody(device: string, name: string): NicknameBody {
  return { game: GAME_ID, device, name };
}

/** The nickname on this device, or null (none yet, unreadable, or storage refused). */
export function loadNickname(store: KeyValueStore | null = browserStore()): StoredNickname | null {
  try {
    const raw = store?.getItem(NICKNAME_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Record<keyof StoredNickname | 'v', unknown>> | null;
    if (!data || typeof data !== 'object' || data.v !== NICKNAME_VERSION) return null;
    if (typeof data.name !== 'string' || !isNickname(data.name)) return null;
    return { name: data.name, sent: data.sent === true };
  } catch {
    return null;
  }
}

function write(value: StoredNickname, store: KeyValueStore | null): boolean {
  try {
    if (!store) return false;
    store.setItem(NICKNAME_KEY, JSON.stringify({ v: NICKNAME_VERSION, ...value }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Keeps a new or changed nickname, not sent yet. The same name again keeps its sent mark. Returns
 * false when the device refused (the game still goes on; it asks again on the next page load).
 */
export function saveNickname(name: string, store: KeyValueStore | null = browserStore()): boolean {
  const before = loadNickname(store);
  return write({ name, sent: before?.name === name && before.sent }, store);
}

/** Marks `name` as sent, unless the player changed it while it was on its way. */
export function markSent(name: string, store: KeyValueStore | null = browserStore()): boolean {
  const now = loadNickname(store);
  if (!now || now.name !== name) return false;
  return now.sent || write({ name, sent: true }, store);
}

export function outcomeOf(status: number): NicknameOutcome {
  if (status === 204) return 'sent';
  if (status === 429) return 'busy';
  return 'failed';
}

type Fetch = (url: string, init: RequestInit) => Promise<{ status: number }>;

/**
 * Sends the nickname and says how it went. Never throws: no connection, a refused or thrown
 * request and a timeout all come back as an outcome. Offline it does not try at all.
 */
export async function sendNickname(body: NicknameBody, fetcher: Fetch, online: boolean, timeoutMs = SEND_TIMEOUT_MS): Promise<NicknameOutcome> {
  if (!online) return 'offline';
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    // A JSON string sent as text/plain keeps it a simple request: no preflight.
    const response = await fetcher(NICKNAME_ENDPOINT, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(body),
      signal: abort.signal,
    });
    return outcomeOf(response.status);
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
