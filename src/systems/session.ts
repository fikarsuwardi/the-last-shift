import { PREFERS_REDUCED_MOTION } from '../config';
import { detectLang, type Lang } from '../i18n/lang';
import { newRun, type ChapterId, type RunState } from './runState';
import { DEFAULT_SETTINGS, SaveData, type EndingId, type Progress, type Settings } from './saveData';

type Listener = () => void;

/**
 * The game in progress: the current run, the settings and the completion status. Every change
 * is saved at once and listeners (the HUD) are told. Phaser scenes and the UI both go through
 * here instead of touching LocalStorage.
 */
export class Session {
  private current: RunState | null = null;
  private listeners = new Set<Listener>();
  settings: Settings;
  progress: Progress;
  /** False when the last save was refused by the device (private mode, full storage). */
  lastSaveOk = true;

  constructor(
    private readonly save: SaveData,
    private readonly now: () => number = () => Date.now(),
  ) {
    this.settings = save.loadSettings();
    this.progress = save.loadProgress();
  }

  get run(): RunState | null {
    return this.current;
  }

  /** The saved playthrough Continue would resume, if any. */
  savedRun(): RunState | null {
    return this.save.loadRun();
  }

  /**
   * The player has started the story on this device: a shift is open, a saved one exists (New
   * Game writes it at once and nothing removes it) or one was finished. Settings shows the review
   * row only then.
   */
  get hasPlayed(): boolean {
    return this.current !== null || this.save.loadRun() !== null || this.progress.finishedRuns > 0;
  }

  /** The language the game speaks right now. */
  get lang(): Lang {
    return this.settings.language;
  }

  /** Flicker and flashing effects must stay off. */
  get calm(): boolean {
    return this.settings.streamerMode || this.settings.reduceFlashing;
  }

  startNew(chapter: ChapterId = 1): RunState {
    this.current = newRun(this.now(), Math.random, chapter);
    this.persist();
    return this.current;
  }

  /** Resumes the saved playthrough, or returns null when there is none. */
  continueRun(): RunState | null {
    const saved = this.save.loadRun();
    if (!saved) return null;
    this.current = saved;
    this.notify();
    return saved;
  }

  /** Applies a change to the run (pure function), saves it and tells listeners. */
  update(change: (run: RunState) => RunState): void {
    if (!this.current) return;
    const next = change(this.current);
    if (next === this.current) return;
    this.current = next;
    this.persist();
  }

  /** Leaves the run (back to the title). The save stays for Continue. */
  leave(): void {
    this.current = null;
    this.notify();
  }

  /** A playthrough reached an ending: it is unlocked for good and the run counts as finished. */
  recordEnding(ending: EndingId): void {
    const endings = this.progress.endings.includes(ending) ? this.progress.endings : [...this.progress.endings, ending];
    this.progress = { endings, finishedRuns: this.progress.finishedRuns + 1, last: ending };
    this.save.saveProgress(this.progress);
    this.notify();
  }

  setSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.save.saveSettings(this.settings);
    this.notify();
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private persist(): void {
    if (!this.current) return;
    this.current = { ...this.current, savedAt: this.now() };
    this.lastSaveOk = this.save.saveRun(this.current);
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

const browserLanguage = typeof navigator !== 'undefined' ? navigator.language : undefined;

export const session = new Session(
  new SaveData(undefined, { ...DEFAULT_SETTINGS, reduceFlashing: PREFERS_REDUCED_MOTION, language: detectLang(browserLanguage) }),
);
