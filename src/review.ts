/**
 * Player reviews (asked for by the owner on 2026-12-02). From Settings, a player who has started
 * the story can send a score from 1 to 10, an optional text and a name (or nothing, anonymously)
 * to the owner's private report (https://laporan-game.pages.dev, its own project). Only the owner
 * reads them; they are never shown in the game or anywhere public. One review per device: sending
 * again replaces the earlier one on the report.
 *
 * Pure: no Phaser, no DOM. The request goes through the `fetch` it is given and storage through a
 * `KeyValueStore`, so the tests can pass their own. The form is `src/ui/review.ts`.
 */
import { version } from '../package.json';
import type { Lang } from './i18n/lang';
import { browserStore, type KeyValueStore } from './systems/saveData';
import { GAME_ID } from './visitLog';

export const REVIEW_ENDPOINT = 'https://laporan-game.pages.dev/api/review';
/** The last review this device sent, so the form starts from it next time. */
export const REVIEW_KEY = 'tls:review';
export const REVIEW_VERSION = 1;
export const TEXT_MAX = 1000;
export const NAME_MAX = 30;
export const SCORES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** A request that has not answered by then counts as failed, so the Send button comes back. */
export const SEND_TIMEOUT_MS = 15000;

/** What the form holds. `score` is null until one is picked. */
export interface ReviewDraft {
  score: number | null;
  text: string;
  name: string;
  anonymous: boolean;
}

/** The body `POST /api/review` of laporan-game expects. */
export interface ReviewBody {
  game: string;
  device: string;
  score: number;
  text: string;
  name: string;
  anonymous: boolean;
  version: string;
  lang: Lang;
  /** The hidden honeypot field: people leave it empty, form filling bots do not. */
  website: string;
}

/** A review that was sent, as kept on this device. */
export interface StoredReview {
  score: number;
  text: string;
  name: string;
  anonymous: boolean;
  sentAt: number;
}

/** `offline`: not sent because the device has no connection. `busy`: the report said 429. */
export type ReviewOutcome = 'sent' | 'offline' | 'busy' | 'failed';

export const EMPTY_DRAFT: ReviewDraft = { score: null, text: '', name: '', anonymous: false };

export function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10;
}

/**
 * The request body for a draft, trimmed and cut to the limits, or null while no score is picked.
 * Sent anonymously, the name is left out.
 */
export function reviewBody(draft: ReviewDraft, device: string, lang: Lang, website: string): ReviewBody | null {
  if (!isScore(draft.score)) return null;
  return {
    game: GAME_ID,
    device,
    score: draft.score,
    text: draft.text.trim().slice(0, TEXT_MAX),
    name: draft.anonymous ? '' : draft.name.trim().slice(0, NAME_MAX),
    anonymous: draft.anonymous,
    version,
    lang,
    website,
  };
}

/** What the player sees for an answer from the report: 204 saved, 429 its own message. */
export function outcomeOf(status: number): ReviewOutcome {
  if (status === 204) return 'sent';
  if (status === 429) return 'busy';
  return 'failed';
}

type Fetch = (url: string, init: RequestInit) => Promise<{ status: number }>;

/**
 * Sends a review and says how it went. Never throws: no connection, a refused or thrown request
 * and a timeout all come back as an outcome. Offline it does not try at all.
 */
export async function sendReview(body: ReviewBody, fetcher: Fetch, online: boolean, timeoutMs = SEND_TIMEOUT_MS): Promise<ReviewOutcome> {
  if (!online) return 'offline';
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    // A JSON string sent as text/plain keeps it a simple request: no preflight.
    const response = await fetcher(REVIEW_ENDPOINT, {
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

/** The review this device sent last, or null (none, unreadable, or storage refused). */
export function loadReview(store: KeyValueStore | null = browserStore()): StoredReview | null {
  try {
    const raw = store?.getItem(REVIEW_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Record<keyof StoredReview | 'v', unknown>> | null;
    if (!data || typeof data !== 'object' || data.v !== REVIEW_VERSION || !isScore(data.score)) return null;
    return {
      score: data.score,
      text: typeof data.text === 'string' ? data.text.slice(0, TEXT_MAX) : '',
      name: typeof data.name === 'string' ? data.name.slice(0, NAME_MAX) : '',
      anonymous: data.anonymous === true,
      sentAt: typeof data.sentAt === 'number' && Number.isFinite(data.sentAt) ? data.sentAt : 0,
    };
  } catch {
    return null;
  }
}

/** Keeps the review that was just sent. Returns false when the device refused (nothing breaks). */
export function saveReview(body: ReviewBody, sentAt: number, store: KeyValueStore | null = browserStore()): boolean {
  const review: StoredReview = { score: body.score, text: body.text, name: body.name, anonymous: body.anonymous, sentAt };
  try {
    if (!store) return false;
    store.setItem(REVIEW_KEY, JSON.stringify({ v: REVIEW_VERSION, ...review }));
    return true;
  } catch {
    return false;
  }
}
