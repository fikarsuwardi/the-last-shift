import { describe, expect, it, vi } from 'vitest';
import saved170 from './fixtures/save-1.7.0.json';
import {
  NICKNAME_ENDPOINT,
  NICKNAME_KEY,
  NICKNAME_MAX,
  cleanNickname,
  isNickname,
  loadNickname,
  markSent,
  nicknameBody,
  outcomeOf,
  saveNickname,
  sendNickname,
} from './nickname';
import { SaveData, type KeyValueStore } from './systems/saveData';
import { GAME_ID } from './visitLog';

const DEVICE = 'abcdefghij0123456789';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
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

describe('cleanNickname and isNickname', () => {
  it('trims, folds spaces and drops control characters like the report', () => {
    expect(cleanNickname('  Fikar   S  ')).toBe('Fikar S');
    expect(cleanNickname('Ab\ncd\t\u0007e')).toBe('Ab cd e');
  });

  it('cuts at 20 characters, an emoji counting as one', () => {
    expect(cleanNickname('a'.repeat(25))).toBe('a'.repeat(NICKNAME_MAX));
    const emoji = '😀'.repeat(22);
    expect([...cleanNickname(emoji)].length).toBe(NICKNAME_MAX);
  });

  it('needs 2 to 20 characters after cleaning', () => {
    expect(isNickname(cleanNickname(''))).toBe(false);
    expect(isNickname(cleanNickname('  a  '))).toBe(false);
    expect(isNickname(cleanNickname('Al'))).toBe(true);
    expect(isNickname(cleanNickname('😀😀'))).toBe(true);
    expect(isNickname('a'.repeat(21))).toBe(false);
    expect(isNickname(' padded ')).toBe(false);
  });
});

describe('stored nickname', () => {
  it('saves a new name as not sent, then marks it sent', () => {
    const store = memoryStore();
    expect(loadNickname(store)).toBeNull();
    expect(saveNickname('Rani', store)).toBe(true);
    expect(loadNickname(store)).toEqual({ name: 'Rani', sent: false });
    expect(markSent('Rani', store)).toBe(true);
    expect(loadNickname(store)).toEqual({ name: 'Rani', sent: true });
    expect(JSON.parse(store.data.get(NICKNAME_KEY)!)).toEqual({ v: 1, name: 'Rani', sent: true });
  });

  it('keeps the sent mark for the same name and drops it for a new one', () => {
    const store = memoryStore();
    saveNickname('Rani', store);
    markSent('Rani', store);
    saveNickname('Rani', store);
    expect(loadNickname(store)?.sent).toBe(true);
    saveNickname('Dewi', store);
    expect(loadNickname(store)).toEqual({ name: 'Dewi', sent: false });
  });

  it('does not mark a name that was changed while it was being sent', () => {
    const store = memoryStore();
    saveNickname('Rani', store);
    saveNickname('Dewi', store);
    expect(markSent('Rani', store)).toBe(false);
    expect(loadNickname(store)).toEqual({ name: 'Dewi', sent: false });
  });

  it('ignores unreadable, old or invalid data and survives refused storage', () => {
    expect(loadNickname(memoryStore({ [NICKNAME_KEY]: '{oops' }))).toBeNull();
    expect(loadNickname(memoryStore({ [NICKNAME_KEY]: JSON.stringify({ v: 2, name: 'Rani', sent: true }) }))).toBeNull();
    expect(loadNickname(memoryStore({ [NICKNAME_KEY]: JSON.stringify({ v: 1, name: 'R', sent: true }) }))).toBeNull();
    expect(loadNickname(memoryStore({ [NICKNAME_KEY]: JSON.stringify({ v: 1, name: 'Rani', sent: 'yes' }) }))).toEqual({ name: 'Rani', sent: false });
    expect(loadNickname(blockedStore)).toBeNull();
    expect(saveNickname('Rani', blockedStore)).toBe(false);
    expect(markSent('Rani', blockedStore)).toBe(false);
    expect(loadNickname(null)).toBeNull();
    expect(saveNickname('Rani', null)).toBe(false);
  });
});

describe('a save from 1.7.0 (recorded from the 1.7.0 build on localhost)', () => {
  const fixture = saved170 as Record<string, string>;

  it('plays on exactly as it was once a nickname is set and sent', () => {
    const store = memoryStore(fixture);
    const before = new SaveData(store);
    const run = before.loadRun();
    const settings = before.loadSettings();
    expect(run).not.toBeNull();
    expect(run?.clues).toEqual(['C2']);
    expect(run?.beat).toBe('visit:daniel-1:greet');
    expect(settings.language).toBe('id');

    // No nickname yet: the card will ask once.
    expect(loadNickname(store)).toBeNull();
    saveNickname('Pemain Lama', store);
    markSent('Pemain Lama', store);

    // Every key the 1.7.0 build wrote is byte for byte the same; the only new one is the nickname.
    for (const [key, value] of Object.entries(fixture)) expect(store.data.get(key)).toBe(value);
    expect([...store.data.keys()].filter((k) => !(k in fixture))).toEqual([NICKNAME_KEY]);
    const after = new SaveData(store);
    expect(after.loadRun()).toEqual(run);
    expect(after.loadSettings()).toEqual(settings);
  });

  it('leaves endings found (the progress key) untouched too', () => {
    const store = memoryStore(fixture);
    new SaveData(store).saveProgress({ endings: ['prevented', 'loop'], finishedRuns: 2, last: 'loop' });
    const progress = store.data.get('tls:progress');
    const loaded = new SaveData(store).loadProgress();
    saveNickname('Pemain Lama', store);
    expect(store.data.get('tls:progress')).toBe(progress);
    expect(new SaveData(store).loadProgress()).toEqual(loaded);
  });
});

describe('sendNickname', () => {
  it('posts text JSON to the report, so there is no preflight', async () => {
    const fetcher = vi.fn(async () => ({ status: 204 }));
    const body = nicknameBody(DEVICE, 'Rani');
    expect(body).toEqual({ game: GAME_ID, device: DEVICE, name: 'Rani' });
    await expect(sendNickname(body, fetcher, true)).resolves.toBe('sent');
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(NICKNAME_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(String(init.body))).toEqual({ game: 'the-last-shift', device: DEVICE, name: 'Rani' });
  });

  it('does not try offline and reports every failure without throwing', async () => {
    const never = vi.fn(async () => ({ status: 204 }));
    await expect(sendNickname(nicknameBody(DEVICE, 'Rani'), never, false)).resolves.toBe('offline');
    expect(never).not.toHaveBeenCalled();
    await expect(sendNickname(nicknameBody(DEVICE, 'Rani'), async () => ({ status: 429 }), true)).resolves.toBe('busy');
    await expect(sendNickname(nicknameBody(DEVICE, 'Rani'), async () => ({ status: 500 }), true)).resolves.toBe('failed');
    await expect(
      sendNickname(nicknameBody(DEVICE, 'Rani'), async () => {
        throw new TypeError('network');
      }, true),
    ).resolves.toBe('failed');
  });

  it('gives up after the timeout', async () => {
    const hang = (_url: string, init: RequestInit) =>
      new Promise<{ status: number }>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
    await expect(sendNickname(nicknameBody(DEVICE, 'Rani'), hang, true, 10)).resolves.toBe('failed');
  });

  it('counts only 204 as sent', () => {
    expect(outcomeOf(204)).toBe('sent');
    expect(outcomeOf(200)).toBe('failed');
    expect(outcomeOf(400)).toBe('failed');
    expect(outcomeOf(429)).toBe('busy');
  });
});
