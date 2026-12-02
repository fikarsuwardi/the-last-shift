import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import {
  NAME_MAX,
  REVIEW_ENDPOINT,
  REVIEW_KEY,
  TEXT_MAX,
  isScore,
  loadReview,
  outcomeOf,
  reviewBody,
  saveReview,
  sendReview,
  type ReviewBody,
} from './review';
import type { KeyValueStore } from './systems/saveData';
import { GAME_ID } from './visitLog';

const DEVICE = 'abcdefghij0123456789';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const blockedStore: KeyValueStore = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

function body(): ReviewBody {
  const b = reviewBody({ score: 8, text: 'Nice', name: 'Fikri', anonymous: false }, DEVICE, 'en', '');
  if (!b) throw new Error('no body');
  return b;
}

describe('review', () => {
  it('goes to the owner report over https', () => {
    expect(REVIEW_ENDPOINT).toBe('https://laporan-game.pages.dev/api/review');
  });

  it('accepts whole scores from 1 to 10 only', () => {
    for (let s = 1; s <= 10; s++) expect(isScore(s)).toBe(true);
    for (const s of [0, 11, 7.5, -1, NaN, '7', null, undefined]) expect(isScore(s)).toBe(false);
  });

  it('builds the body the report expects, trimmed', () => {
    const b = reviewBody({ score: 9, text: '  Loved the ending.\n', name: '  Rina ', anonymous: false }, DEVICE, 'id', '');
    expect(b).toEqual({
      game: GAME_ID,
      device: DEVICE,
      score: 9,
      text: 'Loved the ending.',
      name: 'Rina',
      anonymous: false,
      version,
      lang: 'id',
      website: '',
    });
  });

  it('cuts text and name to their limits', () => {
    const b = reviewBody({ score: 5, text: 'x'.repeat(TEXT_MAX + 50), name: 'n'.repeat(NAME_MAX + 5), anonymous: false }, DEVICE, 'en', '');
    expect(b?.text.length).toBe(TEXT_MAX);
    expect(b?.name.length).toBe(NAME_MAX);
    expect(JSON.stringify(b).length).toBeLessThan(2048);
  });

  it('leaves the name out when sent anonymously', () => {
    const b = reviewBody({ score: 3, text: '', name: 'Rina', anonymous: true }, DEVICE, 'en', '');
    expect(b?.name).toBe('');
    expect(b?.anonymous).toBe(true);
  });

  it('needs a score', () => {
    expect(reviewBody({ score: null, text: 'Hi', name: '', anonymous: false }, DEVICE, 'en', '')).toBeNull();
    expect(reviewBody({ score: 0, text: 'Hi', name: '', anonymous: false }, DEVICE, 'en', '')).toBeNull();
  });

  it('passes the honeypot on as it is', () => {
    expect(reviewBody({ score: 7, text: '', name: '', anonymous: false }, DEVICE, 'en', 'http://spam')?.website).toBe('http://spam');
  });

  it('maps the answers: 204 sent, 429 busy, anything else failed', () => {
    expect(outcomeOf(204)).toBe('sent');
    expect(outcomeOf(429)).toBe('busy');
    for (const status of [200, 400, 403, 413, 500, 0]) expect(outcomeOf(status)).toBe('failed');
  });

  it('posts a simple text/plain request and reads the status', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const outcome = await sendReview(body(), async (url, init) => {
      calls.push({ url, init });
      return { status: 204 };
    }, true);
    expect(outcome).toBe('sent');
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(REVIEW_ENDPOINT);
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.mode).toBe('cors');
    expect(calls[0].init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(String(calls[0].init.body))).toEqual(body());
    expect(await sendReview(body(), async () => ({ status: 429 }), true)).toBe('busy');
    expect(await sendReview(body(), async () => ({ status: 403 }), true)).toBe('failed');
  });

  it('counts a thrown request or a timeout as failed', async () => {
    expect(await sendReview(body(), async () => Promise.reject(new TypeError('Failed to fetch')), true)).toBe('failed');
    const hang = (_url: string, init: RequestInit) =>
      new Promise<{ status: number }>((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    expect(await sendReview(body(), hang, true, 10)).toBe('failed');
  });

  it('does not try while offline', async () => {
    let called = false;
    const outcome = await sendReview(body(), async () => {
      called = true;
      return { status: 204 };
    }, false);
    expect(outcome).toBe('offline');
    expect(called).toBe(false);
  });

  it('keeps the last review sent and reads it back', () => {
    const store = memoryStore();
    expect(loadReview(store)).toBeNull();
    expect(saveReview(body(), 1234, store)).toBe(true);
    expect(store.data.has(REVIEW_KEY)).toBe(true);
    expect(loadReview(store)).toEqual({ score: 8, text: 'Nice', name: 'Fikri', anonymous: false, sentAt: 1234 });
  });

  it('ignores broken or unknown data and a blocked store', () => {
    const store = memoryStore();
    for (const raw of ['{', 'null', '[]', JSON.stringify({ v: 2, score: 5 }), JSON.stringify({ v: 1, score: 11 })]) {
      store.data.set(REVIEW_KEY, raw);
      expect(loadReview(store), raw).toBeNull();
    }
    expect(loadReview(blockedStore)).toBeNull();
    expect(saveReview(body(), 1, blockedStore)).toBe(false);
    expect(saveReview(body(), 1, null)).toBe(false);
  });
});
