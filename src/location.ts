/**
 * Rough player location (asked for by the owner on 2026-12-08). Once the player has started
 * playing, a small card asks whether the game may know roughly where they are, only for the
 * owner's player statistics (the card is `src/ui/locationCard.ts`). Only after "Sure" does the
 * browser ask for its location permission. The position is cut to 2 decimals (about 1 km) before
 * it leaves the device and goes once to the owner's private report
 * (https://laporan-game.pages.dev, its own project). Any answer is kept, so the card never comes
 * back. Never on itch.io; the game never waits for it and every failure is ignored.
 *
 * Pure: no DOM. Requests go through the `fetch` it is given and storage through a
 * `KeyValueStore`, so the tests can pass their own.
 */
import { browserStore, type KeyValueStore } from './systems/saveData';
import { GAME_ID, ITCH_HOST, LIVE_HOST } from './visitLog';

export const LOCATION_ENDPOINT = 'https://laporan-game.pages.dev/api/lokasi';
/** The player's answer to the card: `yes` or `no`. */
export const LOCATION_KEY = 'tls:location';
/** How long after a run starts the card shows, so the opening plays undisturbed. */
export const ASK_DELAY_MS = 15000;
/** A rough fix is enough; a position up to a day old is fine. */
export const GEO_OPTIONS: PositionOptions = { enableHighAccuracy: false, timeout: 15000, maximumAge: 24 * 60 * 60 * 1000 };

export type LocationAnswer = 'yes' | 'no';

/** The body `POST /api/lokasi` of laporan-game expects. */
export interface LocationBody {
  game: string;
  device: string;
  lat: number;
  lon: number;
  akurasi: number;
}

/** 2 decimals, about 1 km. */
export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The request body for a position, or null when the browser gave something unusable. */
export function locationBody(device: string, coords: Pick<GeolocationCoordinates, 'latitude' | 'longitude' | 'accuracy'>): LocationBody | null {
  const { latitude, longitude, accuracy } = coords;
  if (![latitude, longitude, accuracy].every(Number.isFinite)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracy < 0) return null;
  return { game: GAME_ID, device, lat: roundCoord(latitude), lon: roundCoord(longitude), akurasi: Math.round(accuracy) };
}

/** The card shows only where the browser can locate, never on itch.io, and only until answered. */
export function shouldAsk(host: string, hasGeolocation: boolean, answer: LocationAnswer | null): boolean {
  return host !== ITCH_HOST && hasGeolocation && answer === null;
}

/** Only the live site sends (like the visit log); elsewhere the card can be tried, nothing leaves. */
export function shouldSendLocation(host: string, debug: boolean, dev: boolean): boolean {
  return host === LIVE_HOST && !debug && !dev;
}

/** The answer this device gave, or null (none yet, unreadable, or storage refused). */
export function loadAnswer(store: KeyValueStore | null = browserStore()): LocationAnswer | null {
  try {
    const raw = store?.getItem(LOCATION_KEY);
    return raw === 'yes' || raw === 'no' ? raw : null;
  } catch {
    return null;
  }
}

/** Keeps the answer. Returns false when the device refused (the card then simply goes away). */
export function saveAnswer(answer: LocationAnswer, store: KeyValueStore | null = browserStore()): boolean {
  try {
    if (!store) return false;
    store.setItem(LOCATION_KEY, answer);
    return true;
  } catch {
    return false;
  }
}

type Fetch = (url: string, init: RequestInit) => Promise<unknown>;

/** Sends the position once. Never throws; nothing is read back. */
export async function sendLocation(body: LocationBody, fetcher: Fetch): Promise<void> {
  try {
    // A JSON string sent as text/plain keeps it a simple request: no preflight.
    await fetcher(LOCATION_ENDPOINT, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch {
    // The location is optional.
  }
}
