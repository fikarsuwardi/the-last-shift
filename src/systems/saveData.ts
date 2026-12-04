import { isLang, type Lang } from '../i18n/lang';
import { parseRun, type ChapterId, type RunState } from './runState';

/**
 * Everything the game keeps on the device, in LocalStorage under `tls:` keys:
 *   tls:run       the current playthrough (Continue)
 *   tls:settings  Streamer Mode, Reduce flashing, sound, volume, language
 *   tls:progress  completion status (endings found)
 * Every access is wrapped in try/catch: private browsing, blocked storage or a full quota must
 * never break the game, it just forgets. Every value carries a version; data this version does
 * not understand is ignored.
 */

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const KEYS = {
  run: 'tls:run',
  settings: 'tls:settings',
  progress: 'tls:progress',
} as const;

export const SETTINGS_VERSION = 1;
export const PROGRESS_VERSION = 1;

export interface Settings {
  /** Larger text, fewer flashes, clearer sound cues, nothing personal on screen. */
  streamerMode: boolean;
  /** No flicker, calmer static. On by default when the device asks for reduced motion. */
  reduceFlashing: boolean;
  /** Sound on or off. Nothing plays before the first tap either way. */
  sound: boolean;
  /** Master volume, 0 to 1. */
  volume: number;
  /** The language the game speaks. A first visit follows the browser's language. */
  language: Lang;
}

export const DEFAULT_SETTINGS: Settings = { streamerMode: false, reduceFlashing: false, sound: true, volume: 0.7, language: 'en' };

export type EndingId = 'prevented' | 'failed' | 'loop' | 'secret' | 'again' | 'ordinary' | 'oranges';
export const ENDING_IDS: readonly EndingId[] = ['prevented', 'failed', 'loop', 'secret', 'again', 'ordinary', 'oranges'];

/** The endings of each chapter, in the order the ending screen shows them. */
export const CHAPTER_ENDINGS: Readonly<Record<ChapterId, readonly EndingId[]>> = {
  1: ['prevented', 'failed', 'loop', 'secret'],
  2: ['again', 'ordinary', 'oranges'],
};

export function isEndingId(value: unknown): value is EndingId {
  return typeof value === 'string' && (ENDING_IDS as readonly string[]).includes(value);
}

export interface Progress {
  /** Endings reached at least once. */
  endings: EndingId[];
  /** Playthroughs that reached an ending. */
  finishedRuns: number;
  /** The ending reached most recently (since 1.6: chapter 2 opens with Sam remembering it). */
  last?: EndingId;
}

/** This browser's LocalStorage, or null when the device refuses it. */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export class SaveData {
  constructor(
    private readonly store: KeyValueStore | null = browserStore(),
    private readonly defaults: Settings = DEFAULT_SETTINGS,
  ) {}

  /** The saved playthrough, or null when there is none (or it cannot be read). */
  loadRun(): RunState | null {
    return parseRun(this.read(KEYS.run));
  }

  /** Saves the playthrough. Returns false when the device refused (the game keeps going). */
  saveRun(run: RunState): boolean {
    return this.write(KEYS.run, run);
  }

  clearRun(): void {
    this.remove(KEYS.run);
  }

  loadSettings(): Settings {
    const raw = this.read(KEYS.settings) as Partial<Record<keyof Settings | 'v', unknown>> | null;
    const s = { ...this.defaults };
    if (!raw || typeof raw !== 'object' || raw.v !== SETTINGS_VERSION) return s;
    if (typeof raw.streamerMode === 'boolean') s.streamerMode = raw.streamerMode;
    if (typeof raw.reduceFlashing === 'boolean') s.reduceFlashing = raw.reduceFlashing;
    // Added in Milestone 6: older settings simply do not have them yet.
    if (typeof raw.sound === 'boolean') s.sound = raw.sound;
    if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) s.volume = Math.max(0, Math.min(1, raw.volume));
    // Added in 1.1: settings saved before then keep the language of the defaults (the browser's).
    if (isLang(raw.language)) s.language = raw.language;
    return s;
  }

  saveSettings(settings: Settings): boolean {
    return this.write(KEYS.settings, { v: SETTINGS_VERSION, ...settings });
  }

  loadProgress(): Progress {
    const raw = this.read(KEYS.progress) as Partial<Record<keyof Progress | 'v', unknown>> | null;
    const empty: Progress = { endings: [], finishedRuns: 0 };
    if (!raw || typeof raw !== 'object' || raw.v !== PROGRESS_VERSION) return empty;
    const endings = Array.isArray(raw.endings) ? [...new Set(raw.endings.filter(isEndingId))] : [];
    const runs = typeof raw.finishedRuns === 'number' && Number.isFinite(raw.finishedRuns) ? Math.max(0, Math.floor(raw.finishedRuns)) : 0;
    return isEndingId(raw.last) ? { endings, finishedRuns: runs, last: raw.last } : { endings, finishedRuns: runs };
  }

  saveProgress(progress: Progress): boolean {
    return this.write(KEYS.progress, { v: PROGRESS_VERSION, ...progress });
  }

  private read(key: string): unknown {
    try {
      const raw = this.store?.getItem(key);
      if (raw === null || raw === undefined) return null;
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): boolean {
    try {
      if (!this.store) return false;
      this.store.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  private remove(key: string): void {
    try {
      this.store?.removeItem(key);
    } catch {
      // Ignore, see write().
    }
  }
}
