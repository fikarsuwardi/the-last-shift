import { describe, expect, it } from 'vitest';
import { clockAt, formatClock, SHIFT_LENGTH } from './clock';
import { FIRST_OBJECTIVE, newRun, parseRun, RUN_VERSION, withLocation, withSeen } from './runState';
import { DEFAULT_SETTINGS, KEYS, SaveData, type KeyValueStore } from './saveData';
import { Session } from './session';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

/** A store that refuses everything, like Safari private mode used to. */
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

describe('clock', () => {
  it('shows the night in 12 hour time with a leading zero', () => {
    expect(formatClock(0)).toBe('11:00 PM');
    expect(formatClock(60)).toBe('12:00 AM');
    expect(formatClock(75)).toBe('12:15 AM');
    expect(formatClock(247)).toBe('03:07 AM');
    expect(formatClock(SHIFT_LENGTH)).toBe('04:00 AM');
  });

  it('turns a time of night into minutes after the shift start', () => {
    expect(clockAt(23, 0)).toBe(0);
    expect(clockAt(3, 7)).toBe(247);
    expect(clockAt(3, 58)).toBe(298);
    expect(formatClock(clockAt(2, 30))).toBe('02:30 AM');
  });
});

describe('run state', () => {
  it('starts at 11:00 PM at the counter with nothing found', () => {
    const run = newRun(1000, () => 0.5);
    expect(run).toMatchObject({ v: RUN_VERSION, clock: 0, location: 'counter', objective: FIRST_OBJECTIVE, clues: [], seen: [] });
    expect(run.id).toHaveLength(12);
  });

  it('records inspected objects once and keeps the old object untouched', () => {
    const run = newRun(0);
    const a = withSeen(run, 'printer');
    expect(a.seen).toEqual(['printer']);
    expect(run.seen).toEqual([]);
    expect(withSeen(a, 'printer')).toBe(a);
    expect(withLocation(a, 'counter')).toBe(a);
    expect(withLocation(a, 'backroom').location).toBe('backroom');
  });

  it('rejects data that is not a run, and repairs broken parts of one', () => {
    expect(parseRun(null)).toBeNull();
    expect(parseRun('run')).toBeNull();
    expect(parseRun({ v: 99, id: 'x' })).toBeNull();
    expect(parseRun({ v: RUN_VERSION })).toBeNull();
    const repaired = parseRun({
      v: RUN_VERSION,
      id: 'abc',
      clock: 'late',
      location: 'roof',
      seen: ['printer', 'printer', 7],
      flags: { ok: true, bad: { nested: 1 }, n: Number.NaN },
      choices: { a: 'serve', b: 3 },
    });
    expect(repaired).toMatchObject({ id: 'abc', clock: 0, location: 'counter', seen: ['printer'], flags: { ok: true }, choices: { a: 'serve' } });
    expect(repaired?.objective).toBe(FIRST_OBJECTIVE);
  });
});

describe('save data', () => {
  it('saves and continues a run', () => {
    const store = memoryStore();
    const save = new SaveData(store);
    const run = withSeen(newRun(5), 'register');
    expect(save.saveRun(run)).toBe(true);
    expect(new SaveData(store).loadRun()).toEqual(run);
    save.clearRun();
    expect(save.loadRun()).toBeNull();
  });

  it('ignores broken or foreign data instead of crashing', () => {
    const store = memoryStore();
    store.data.set(KEYS.run, '{not json');
    store.data.set(KEYS.settings, JSON.stringify({ v: 7, streamerMode: true }));
    store.data.set(KEYS.progress, JSON.stringify({ v: 1, endings: ['loop', 'loop', 'nope'], finishedRuns: -3 }));
    const save = new SaveData(store);
    expect(save.loadRun()).toBeNull();
    expect(save.loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(save.loadProgress()).toEqual({ endings: ['loop'], finishedRuns: 0 });
  });

  it('keeps settings and progress separate from the run', () => {
    const store = memoryStore();
    const save = new SaveData(store, { ...DEFAULT_SETTINGS, reduceFlashing: true });
    expect(save.loadSettings().reduceFlashing).toBe(true);
    save.saveSettings({ ...DEFAULT_SETTINGS, streamerMode: true, volume: 0.4 });
    save.saveProgress({ endings: ['failed'], finishedRuns: 1 });
    save.saveRun(newRun(1));
    save.clearRun();
    expect(save.loadSettings()).toEqual({ streamerMode: true, reduceFlashing: false, sound: true, volume: 0.4 });
    expect(save.loadProgress()).toEqual({ endings: ['failed'], finishedRuns: 1 });
  });

  it('reads settings saved before sound existed, and keeps the volume in range', () => {
    const store = memoryStore();
    store.data.set(KEYS.settings, JSON.stringify({ v: 1, streamerMode: true, reduceFlashing: false }));
    expect(new SaveData(store).loadSettings()).toEqual({ ...DEFAULT_SETTINGS, streamerMode: true });
    store.data.set(KEYS.settings, JSON.stringify({ v: 1, streamerMode: false, reduceFlashing: false, sound: false, volume: 7 }));
    expect(new SaveData(store).loadSettings()).toEqual({ streamerMode: false, reduceFlashing: false, sound: false, volume: 1 });
  });

  it('keeps working when the device blocks storage', () => {
    const save = new SaveData(blockedStore);
    expect(save.saveRun(newRun(1))).toBe(false);
    expect(save.loadRun()).toBeNull();
    expect(save.loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(() => save.clearRun()).not.toThrow();
  });
});

describe('session', () => {
  it('saves every change at once, so Continue picks up the same run', () => {
    const store = memoryStore();
    let t = 100;
    const a = new Session(new SaveData(store), () => t);
    let changes = 0;
    a.onChange(() => changes++);
    const run = a.startNew();
    t = 200;
    a.update((r) => withSeen(r, 'printer'));
    a.update((r) => withSeen(r, 'printer'));
    expect(changes).toBe(2);
    a.leave();
    const b = new Session(new SaveData(store), () => t);
    const resumed = b.continueRun();
    expect(resumed?.id).toBe(run.id);
    expect(resumed?.seen).toEqual(['printer']);
    expect(resumed?.savedAt).toBe(200);
  });

  it('replaces the old run on New Game and keeps the settings', () => {
    const store = memoryStore();
    const a = new Session(new SaveData(store));
    a.setSettings({ streamerMode: true });
    const first = a.startNew();
    const second = a.startNew();
    expect(second.id).not.toBe(first.id);
    const b = new Session(new SaveData(store));
    expect(b.savedRun()?.id).toBe(second.id);
    expect(b.settings.streamerMode).toBe(true);
    expect(b.calm).toBe(true);
  });

  it('reports a refused save and keeps the run in memory', () => {
    const s = new Session(new SaveData(blockedStore));
    s.startNew();
    expect(s.lastSaveOk).toBe(false);
    s.update((r) => withSeen(r, 'clock'));
    expect(s.run?.seen).toEqual(['clock']);
    expect(s.continueRun()).toBeNull();
  });

  it('remembers endings across runs, each one once, and counts finished runs', () => {
    const store = memoryStore();
    const a = new Session(new SaveData(store));
    a.startNew();
    a.recordEnding('failed');
    a.startNew();
    a.recordEnding('failed');
    a.recordEnding('loop');
    const b = new Session(new SaveData(store));
    expect(b.progress).toEqual({ endings: ['failed', 'loop'], finishedRuns: 3 });
  });
});
