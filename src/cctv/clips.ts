import type { ClueId } from '../story/clues';
import { formatClock } from '../systems/clock';
import { visitDone } from '../story/visits';
import type { RunState } from '../systems/runState';

/**
 * CCTV data: the four cameras and the recordings the player can rewind. Pure data plus the math
 * to place people at a moment of a clip, so story milestones only add clips (the 3:12 anomaly on
 * camera 4 arrives in Milestone 4).
 */

export interface Camera {
  id: number;
  label: string;
  name: string;
}

export const CAMERAS: readonly Camera[] = [
  { id: 0, label: 'CAM 1', name: 'Entrance' },
  { id: 1, label: 'CAM 2', name: 'Aisle' },
  { id: 2, label: 'CAM 3', name: 'Counter' },
  { id: 3, label: 'CAM 4', name: 'Storage' },
];

/** Position in the feed, 0 to 1 on both axes, at a time in seconds. */
export interface Keyframe {
  t: number;
  x: number;
  y: number;
}

export interface Actor {
  id: string;
  kind: 'clerk' | 'customer' | 'figure';
  umbrella?: boolean;
  keys: Keyframe[];
}

/** Something odd in a clip. It is highlighted while on screen and can be tapped. */
export interface Detail {
  id: string;
  t0: number;
  t1: number;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  text: string;
  /** Tapping it pins this clue. */
  clue?: ClueId;
}

export interface Clip {
  id: string;
  camera: number;
  /** Clock minute the recording starts (minutes after 11:00 PM; negative is before the shift). */
  at: number;
  seconds: number;
  title: string;
  actors: Actor[];
  details: Detail[];
  available: (run: RunState) => boolean;
}

export const CLIPS: readonly Clip[] = [
  {
    id: 'arrival',
    camera: 0,
    at: -2,
    seconds: 14,
    title: 'You arrive',
    actors: [
      {
        id: 'sam',
        kind: 'clerk',
        umbrella: true,
        keys: [
          { t: 0, x: 0.1, y: 0.66 },
          { t: 3, x: 0.3, y: 0.64 },
          { t: 5.5, x: 0.44, y: 0.6 },
          { t: 8.5, x: 0.44, y: 0.6 },
          { t: 11.5, x: 0.7, y: 0.5 },
          { t: 14, x: 0.96, y: 0.44 },
        ],
      },
    ],
    details: [
      {
        id: 'arrival-look',
        t0: 5.5,
        t1: 8.5,
        x: 0.34,
        y: 0.22,
        w: 0.2,
        h: 0.52,
        title: 'You look up',
        text: 'For three seconds you stand still and look straight into the camera. You do not remember doing that.',
      },
    ],
    available: () => true,
  },
  {
    id: 'daniel-in',
    camera: 0,
    at: 2,
    seconds: 9,
    title: 'Man in a blue jacket',
    actors: [
      {
        id: 'daniel',
        kind: 'customer',
        keys: [
          { t: 0, x: 0.12, y: 0.64 },
          { t: 1.5, x: 0.2, y: 0.62 },
          { t: 9, x: 0.97, y: 0.46 },
        ],
      },
    ],
    details: [],
    available: (run) => visitDone(run, 'daniel-1'),
  },
  {
    id: 'daniel-pay',
    camera: 2,
    at: 3,
    seconds: 10,
    title: 'He pays',
    actors: [
      { id: 'you', kind: 'clerk', keys: [{ t: 0, x: 0.56, y: 0.6 }, { t: 10, x: 0.56, y: 0.6 }] },
      { id: 'daniel', kind: 'customer', keys: [{ t: 0, x: 0.16, y: 0.74 }, { t: 10, x: 0.16, y: 0.74 }] },
    ],
    details: [
      {
        id: 'printer-early',
        t0: 3,
        t1: 6,
        x: 0.36,
        y: 0.44,
        w: 0.2,
        h: 0.26,
        title: 'The printer starts early',
        text: 'The receipt starts printing two seconds before you take his money. Nobody touches the register.',
      },
    ],
    available: (run) => visitDone(run, 'daniel-1'),
  },
  {
    id: 'daniel-out',
    camera: 0,
    at: 4,
    seconds: 12,
    title: 'He leaves',
    actors: [
      {
        id: 'daniel',
        kind: 'customer',
        keys: [
          { t: 0, x: 0.97, y: 0.46 },
          { t: 5, x: 0.2, y: 0.62 },
          { t: 8.5, x: 0.2, y: 0.62 },
          { t: 10, x: 0.12, y: 0.64 },
        ],
      },
    ],
    details: [
      {
        id: 'looks-back',
        t0: 5,
        t1: 8.5,
        x: 0.1,
        y: 0.24,
        w: 0.2,
        h: 0.5,
        title: 'He looks back',
        text: 'In the doorway he stops and looks back at the counter for three seconds. Then he walks into the rain without opening his umbrella.',
      },
    ],
    available: (run) => visitDone(run, 'daniel-1'),
  },
  {
    id: 'storage-312',
    camera: 3,
    at: 252,
    seconds: 12,
    title: 'Someone in the storage room',
    actors: [
      {
        id: 'figure',
        kind: 'figure',
        keys: [
          { t: 0, x: 0.5, y: 0.66 },
          { t: 8, x: 0.5, y: 0.66 },
          { t: 10, x: 0.56, y: 0.64 },
          { t: 12, x: 0.68, y: 0.6 },
        ],
      },
    ],
    details: [
      {
        id: 'figure-312',
        t0: 0,
        t1: 12,
        x: 0.36,
        y: 0.14,
        w: 0.28,
        h: 0.56,
        title: 'Someone in a store vest',
        text: 'Inside the locked storage room, someone in an Evergreen 24 vest is writing on a receipt roll. At the end they turn their back to the lens. Nobody came in.',
        clue: 'C6',
      },
    ],
    available: (run) => run.flags['started:cctv-anomaly'] === true,
  },
];

/** Someone standing in a live feed right now (camera 4 during the 3:12 anomaly). */
export function liveFigure(run: RunState, camera: number): Actor | null {
  if (camera !== 3) return null;
  const live = run.flags['started:cctv-anomaly'] === true && !run.clues.includes('C6');
  return live ? { id: 'figure', kind: 'figure', keys: [{ t: 0, x: 0.5, y: 0.66 }] } : null;
}

export function clipsFor(run: RunState, camera: number): Clip[] {
  return CLIPS.filter((c) => c.camera === camera && c.available(run));
}

/** Where an actor is at time t, or null before their first or after their last keyframe. */
export function actorAt(actor: Actor, t: number): { x: number; y: number } | null {
  const keys = actor.keys;
  if (keys.length === 0 || t < keys[0].t || t > keys[keys.length - 1].t) return null;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  const last = keys[keys.length - 1];
  return { x: last.x, y: last.y };
}

/** Details showing at time t. */
export function detailsAt(clip: Clip, t: number): Detail[] {
  return clip.details.filter((d) => t >= d.t0 && t <= d.t1);
}

/** Point (0 to 1) inside a detail's box. */
export function hitDetail(details: readonly Detail[], x: number, y: number): Detail | null {
  return details.find((d) => x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) ?? null;
}

/** "11:00 PM" plus seconds: "11:00:23 PM". */
export function stamp(clockMinute: number, seconds: number): string {
  const base = formatClock(clockMinute + Math.floor(seconds / 60));
  const s = String(Math.floor(seconds) % 60).padStart(2, '0');
  return base.replace(/ (AM|PM)$/, `:${s} $1`);
}
