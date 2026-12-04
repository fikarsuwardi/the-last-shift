import type { TextKey } from '../i18n/text';
import { isLocationId, type LocationId } from '../store/hotspots';

/**
 * One playthrough, as plain data. Pure functions only (no Phaser, no storage), so it can be
 * saved as JSON and unit tested. The story (src/story) decides beats, objectives, clues and
 * choices; this file only stores them.
 */

export const RUN_VERSION = 1;

export type FlagValue = boolean | number | string;

/** The room the player is in. The store is the hub; the back room is its own small scene. */
export type RoomId = 'store' | 'backroom';

/**
 * The story chapter a run plays. Chapter 2 (1.6.0) is the same night again, remembered: the same
 * steps and ids, with its own lines, receipts, clues and endings (src/story/chapter.ts).
 */
export type ChapterId = 1 | 2;
export const CHAPTER_IDS: readonly ChapterId[] = [1, 2];
export const ROOM_IDS: readonly RoomId[] = ['store', 'backroom'];

export interface RunState {
  /** Save format version. */
  v: number;
  /** Random id of this playthrough. */
  id: string;
  /** Which chapter this night is (saves from before 1.6 are chapter 1). */
  chapter: ChapterId;
  /** Epoch milliseconds. */
  startedAt: number;
  savedAt: number;
  /** Minutes after 11:00 PM (src/systems/clock.ts). */
  clock: number;
  /** Current story beat id. */
  beat: string;
  /** The objective as a text key (see src/story/beats.ts). Kept for reference; the HUD works it out again. */
  objective: string;
  /** The room the player is in. */
  room: RoomId;
  /** Where the player was looking in the store. */
  location: LocationId;
  /** Collected clue ids, in the order found. */
  clues: string[];
  /** Inspected hotspot ids. */
  seen: string[];
  flags: Record<string, FlagValue>;
  /** Choice id to the option picked. */
  choices: Record<string, string>;
}

export const FIRST_BEAT = 'opening-message';
/** A text key (src/i18n). Saves from before 1.1 hold English text here; the HUD never reads it. */
export const FIRST_OBJECTIVE: TextKey = 'obj.checkPhone';

function randomId(random: () => number): string {
  let id = '';
  for (let i = 0; i < 12; i++) id += Math.floor(random() * 36).toString(36);
  return id;
}

export function newRun(now: number, random: () => number = Math.random, chapter: ChapterId = 1): RunState {
  return {
    v: RUN_VERSION,
    id: randomId(random),
    chapter,
    startedAt: now,
    savedAt: now,
    clock: 0,
    beat: FIRST_BEAT,
    objective: FIRST_OBJECTIVE,
    room: 'store',
    location: 'counter',
    clues: [],
    seen: [],
    flags: {},
    choices: {},
  };
}

/** The run with this hotspot marked as inspected (unchanged if it already was). */
export function withSeen(run: RunState, hotspotId: string): RunState {
  if (run.seen.includes(hotspotId)) return run;
  return { ...run, seen: [...run.seen, hotspotId] };
}

export function withLocation(run: RunState, location: LocationId): RunState {
  return run.location === location ? run : { ...run, location };
}

/** Moves the in-game clock (minutes after 11:00 PM). It only ever moves forward. */
export function withClock(run: RunState, clock: number): RunState {
  return clock > run.clock ? { ...run, clock } : run;
}

/** Sets the clock even if that is earlier. Only the night looping back uses this. */
export function withClockSetTo(run: RunState, clock: number): RunState {
  return clock === run.clock ? run : { ...run, clock };
}

export function withRoom(run: RunState, room: RoomId): RunState {
  return run.room === room ? run : { ...run, room };
}

/** The run with this clue collected (unchanged if it already was). */
export function withClue(run: RunState, clueId: string): RunState {
  if (run.clues.includes(clueId)) return run;
  return { ...run, clues: [...run.clues, clueId] };
}

export function withFlag(run: RunState, key: string, value: FlagValue): RunState {
  return run.flags[key] === value ? run : { ...run, flags: { ...run.flags, [key]: value } };
}

export function withChoice(run: RunState, key: string, option: string): RunState {
  return run.choices[key] === option ? run : { ...run, choices: { ...run.choices, [key]: option } };
}

export function withBeat(run: RunState, beat: string, objective: string): RunState {
  return run.beat === beat && run.objective === objective ? run : { ...run, beat, objective };
}

export function isRoomId(value: unknown): value is RoomId {
  return typeof value === 'string' && (ROOM_IDS as readonly string[]).includes(value);
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.filter((v): v is string => typeof v === 'string');
  return [...new Set(items)];
}

function record<T>(value: unknown, keep: (v: unknown) => v is T): Record<string, T> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) if (keep(v)) out[k] = v;
  return out;
}

const isFlag = (v: unknown): v is FlagValue => typeof v === 'boolean' || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v));
const isString = (v: unknown): v is string => typeof v === 'string';

/**
 * Untrusted stored data into a run, or null when it is not a run this version understands.
 * Broken parts are dropped or reset rather than crashing the game.
 */
export function parseRun(value: unknown): RunState | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const r = value as Record<string, unknown>;
  if (r.v !== RUN_VERSION || typeof r.id !== 'string' || r.id.length === 0) return null;
  const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  return {
    v: RUN_VERSION,
    id: r.id,
    chapter: r.chapter === 2 ? 2 : 1,
    startedAt: num(r.startedAt, 0),
    savedAt: num(r.savedAt, 0),
    clock: Math.max(0, Math.round(num(r.clock, 0))),
    beat: typeof r.beat === 'string' && r.beat ? r.beat : FIRST_BEAT,
    objective: typeof r.objective === 'string' && r.objective ? r.objective : FIRST_OBJECTIVE,
    room: isRoomId(r.room) ? r.room : 'store',
    location: isLocationId(r.location) ? r.location : 'counter',
    clues: stringList(r.clues) ?? [],
    seen: stringList(r.seen) ?? [],
    flags: record(r.flags, isFlag) ?? {},
    choices: record(r.choices, isString) ?? {},
  };
}
