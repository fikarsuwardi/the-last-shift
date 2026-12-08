import { describe, expect, it, vi } from 'vitest';
import {
  GEO_OPTIONS,
  LOCATION_ENDPOINT,
  LOCATION_KEY,
  loadAnswer,
  locationBody,
  roundCoord,
  saveAnswer,
  sendLocation,
  shouldAsk,
  shouldSendLocation,
} from './location';
import type { KeyValueStore } from './systems/saveData';
import { GAME_ID, ITCH_HOST, LIVE_HOST } from './visitLog';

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

describe('location body', () => {
  it('cuts the position to 2 decimals and rounds the accuracy', () => {
    expect(locationBody(DEVICE, { latitude: -7.98123, longitude: 112.63049, accuracy: 35.6 })).toEqual({
      game: GAME_ID,
      device: DEVICE,
      lat: -7.98,
      lon: 112.63,
      akurasi: 36,
    });
    expect(roundCoord(-6.205)).toBeCloseTo(-6.2, 5);
    expect(roundCoord(106.8456)).toBe(106.85);
  });

  it('refuses positions that cannot be real', () => {
    expect(locationBody(DEVICE, { latitude: Number.NaN, longitude: 1, accuracy: 1 })).toBeNull();
    expect(locationBody(DEVICE, { latitude: 91, longitude: 1, accuracy: 1 })).toBeNull();
    expect(locationBody(DEVICE, { latitude: 1, longitude: 181, accuracy: 1 })).toBeNull();
    expect(locationBody(DEVICE, { latitude: 1, longitude: 1, accuracy: Number.POSITIVE_INFINITY })).toBeNull();
    expect(locationBody(DEVICE, { latitude: 1, longitude: 1, accuracy: -1 })).toBeNull();
  });

  it('asks the browser for a rough, day old fix at most', () => {
    expect(GEO_OPTIONS).toEqual({ enableHighAccuracy: false, timeout: 15000, maximumAge: 86400000 });
  });
});

describe('when the card shows and the position goes out', () => {
  it('shows until answered, never on itch.io or without geolocation', () => {
    expect(shouldAsk(LIVE_HOST, true, null)).toBe(true);
    expect(shouldAsk('localhost', true, null)).toBe(true);
    expect(shouldAsk(ITCH_HOST, true, null)).toBe(false);
    expect(shouldAsk(LIVE_HOST, false, null)).toBe(false);
    expect(shouldAsk(LIVE_HOST, true, 'yes')).toBe(false);
    expect(shouldAsk(LIVE_HOST, true, 'no')).toBe(false);
  });

  it('sends from the live site only', () => {
    expect(shouldSendLocation(LIVE_HOST, false, false)).toBe(true);
    expect(shouldSendLocation(LIVE_HOST, true, false)).toBe(false);
    expect(shouldSendLocation(LIVE_HOST, false, true)).toBe(false);
    expect(shouldSendLocation('localhost', false, false)).toBe(false);
    expect(shouldSendLocation(ITCH_HOST, false, false)).toBe(false);
  });
});

describe('the answer', () => {
  it('is kept and read back', () => {
    const store = memoryStore();
    expect(loadAnswer(store)).toBeNull();
    expect(saveAnswer('no', store)).toBe(true);
    expect(store.data.get(LOCATION_KEY)).toBe('no');
    expect(loadAnswer(store)).toBe('no');
    saveAnswer('yes', store);
    expect(loadAnswer(store)).toBe('yes');
  });

  it('ignores anything else and survives refused storage', () => {
    const store = memoryStore();
    store.data.set(LOCATION_KEY, 'maybe');
    expect(loadAnswer(store)).toBeNull();
    expect(loadAnswer(blockedStore)).toBeNull();
    expect(saveAnswer('yes', blockedStore)).toBe(false);
    expect(saveAnswer('yes', null)).toBe(false);
  });
});

describe('sending', () => {
  it('posts the body once as text JSON without a preflight', async () => {
    const fetcher = vi.fn(async () => ({ status: 204 }));
    const body = { game: GAME_ID, device: DEVICE, lat: -7.98, lon: 112.63, akurasi: 36 };
    await sendLocation(body, fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(LOCATION_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('never throws', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('offline');
    });
    await expect(sendLocation({ game: GAME_ID, device: DEVICE, lat: 0, lon: 0, akurasi: 1 }, fetcher)).resolves.toBeUndefined();
  });
});
