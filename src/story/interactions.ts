import { BACKROOM_HOTSPOTS } from '../store/backroom';
import { HOTSPOTS, LOCATIONS, type Hotspot } from '../store/hotspots';
import { txt, type TextKey, type TextRef } from '../i18n/text';
import type { RoomId, RunState } from '../systems/runState';
import type { ClueId } from './clues';
import { ITEMS } from './items';
import { canStartFinale } from './finale';
import { canStartNext, nextStep, unreadEventReceipts } from './night';
import { NOTES } from './notes';
import { COUNTER_CLEAN } from './opening';
import type { StoryLine } from './types';
import { seatedLines } from './visitData2';
import { currentVisit, latestReceipt, phaseOf, receiptToRead, seatOf } from './visits';

/**
 * What tapping an object does, given the state of the night. Pure: the UI shows the result and
 * applies actions. Story content goes here (or in the data files), not in the scenes. Every text
 * is a key or reference into src/i18n; the UI writes it in the player's language.
 */

export interface PaperRow {
  text: TextRef;
  /** Red: the detail that matters. */
  mark?: boolean;
  /** Pale: crossed out, written small, or empty. */
  faint?: boolean;
}

/** Something written or printed, shown as a paper close-up. */
export interface Paper {
  kind: 'log' | 'schedule' | 'receipt' | 'note';
  heading?: TextKey;
  rows: PaperRow[];
  footer?: TextKey;
}

export type ActionId = 'wipe-counter' | 'wait-customer' | 'fetch-item';

export interface InspectAction {
  id: ActionId;
  label: TextKey;
}

export type Interaction =
  | {
      kind: 'inspect';
      tag: TextKey;
      title: TextKey;
      lines: TextRef[];
      /** A close-up list (shelves, fridge). */
      list?: TextKey[];
      paper?: Paper;
      clues?: ClueId[];
      actions?: InspectAction[];
      /** Reading this takes a note off the counter (or out of a locker). */
      note?: string;
    }
  | { kind: 'open'; view: 'phone' | 'cctv' }
  | { kind: 'enter'; room: RoomId }
  /** An item on the counter: scan it. */
  | { kind: 'scan'; item: string; label: TextRef }
  /** The register while a customer is paying. */
  | { kind: 'pay' }
  | { kind: 'receipt'; receipt: string }
  /** A customer: what they say when tapped. */
  | { kind: 'talk'; lines: StoryLine[] };

export const ALL_HOTSPOTS: readonly Hotspot[] = [...HOTSPOTS, ...BACKROOM_HOTSPOTS];

export function anyHotspot(id: string): Hotspot | undefined {
  return ALL_HOTSPOTS.find((h) => h.id === id);
}

function inspect(spot: Hotspot, extra: Partial<Extract<Interaction, { kind: 'inspect' }>> = {}): Interaction {
  return { kind: 'inspect', tag: LOCATIONS[spot.location].label, title: spot.name, lines: spot.text ? [spot.text] : [], ...extra };
}

/** Phases when a customer stands at the counter. */
const AT_COUNTER = ['greet', 'decide', 'fetch', 'scan', 'pay', 'talk'];

const started = (run: RunState, event: string): boolean => run.flags[`started:${event}`] === true;

const SNACKS: TextKey[] = ['int.snacks1', 'int.snacks2', 'int.snacks3', 'int.snacks4'];

export function interactionFor(spotId: string, run: RunState): Interaction | null {
  if (spotId.startsWith('item:')) {
    const item = ITEMS[spotId.slice(5)];
    if (!item || phaseOf(run) !== 'scan') return null;
    return { kind: 'scan', item: item.id, label: txt('ui.itemPrice', { name: { t: item.name }, price: { money: item.price } }) };
  }
  if (spotId.startsWith('customer:')) {
    const customer = spotId.slice(9);
    const visit = currentVisit(run);
    if (visit && visit.customer === customer && phaseOf(run)) return { kind: 'talk', lines: visit.waiting };
    const seatedTalk = seatOf(run, customer) !== null ? seatedLines(run, customer) : null;
    if (seatedTalk) return { kind: 'talk', lines: seatedTalk };
    return null;
  }
  if (spotId.startsWith('note:')) {
    const note = NOTES[spotId.slice(5)];
    if (!note || run.flags[spotId] !== 'left') return null;
    return { kind: 'inspect', tag: 'loc.counter', title: note.name, lines: [], paper: note.paper, clues: note.clue ? [note.clue] : [], note: note.id };
  }
  const spot = anyHotspot(spotId);
  if (!spot) return null;
  const phase = phaseOf(run);
  const visit = currentVisit(run);
  const two = run.chapter === 2;
  switch (spot.id) {
    // Store.
    case 'phone':
      return { kind: 'open', view: 'phone' };
    case 'cctv':
      return { kind: 'open', view: 'cctv' };
    case 'backroom-door':
      return { kind: 'enter', room: 'backroom' };
    case 'counter': {
      if (run.flags[COUNTER_CLEAN] !== true) {
        return inspect(spot, {
          lines: ['int.counterDirty'],
          actions: [{ id: 'wipe-counter', label: 'int.wipe' }],
        });
      }
      if (phase && visit && AT_COUNTER.includes(phase)) return inspect(spot, { lines: [txt('int.counterWaiting', { name: { t: visit.name } })] });
      if (canStartNext(run)) {
        const next = nextStep(run)!;
        return inspect(spot, {
          lines: [two ? 'int2.counterClean' : 'int.counterClean', 'int.counterQuiet'],
          actions: [{ id: 'wait-customer', label: next.waitLabel }],
        });
      }
      if (canStartFinale(run)) {
        return inspect(spot, {
          lines: ['int.counterFinal', 'int.counterJacket'],
          actions: [{ id: 'wait-customer', label: 'int.decide' }],
        });
      }
      return inspect(spot, { lines: [two ? 'int2.counterClean' : 'int.counterClean'] });
    }
    case 'register':
      if (phase === 'pay') return { kind: 'pay' };
      return inspect(spot, two ? {} : { clues: ['C2'] });
    case 'printer': {
      const waiting = receiptToRead(run);
      if (waiting) return { kind: 'receipt', receipt: waiting };
      const printed = unreadEventReceipts(run)[0];
      if (printed) return { kind: 'receipt', receipt: printed };
      if (phase === 'talk' || phase === 'leaving') return inspect(spot, { lines: ['int.printing'] });
      const latest = latestReceipt(run);
      if (latest) return { kind: 'receipt', receipt: latest };
      return inspect(spot);
    }
    case 'clock':
      return inspect(spot, { lines: [txt('int.clock', { time: { clock: run.clock } })] });
    case 'shelf-snacks':
      if (phase === 'fetch' && visit?.fetch?.from === 'shelf-snacks') {
        return inspect(spot, {
          lines: ['int.noodlesFound'],
          list: SNACKS,
          actions: [{ id: 'fetch-item', label: visit.fetch.label }],
        });
      }
      return inspect(spot, { list: SNACKS });
    case 'shelf-supplies':
      return inspect(spot, {
        list: ['int.supplies1', 'int.supplies2', 'int.supplies3', 'int.supplies4'],
      });
    case 'fridge':
      return inspect(spot, { list: ['int.fridge1', 'int.fridge2', 'int.fridge3', 'int.fridge4'] });
    case 'storage-door':
      if (run.flags['storage-key'] === true) {
        const roll = NOTES[two ? 'c2-storage-roll' : 'storage-roll'];
        return inspect(spot, { lines: ['int.storageOpen'], paper: roll.paper, clues: roll.clue ? [roll.clue] : [] });
      }
      return inspect(spot);
    case 'windows':
      if (seatOf(run, 'daniel') !== null) return inspect(spot, { lines: ['int.windowsDaniel'] });
      return inspect(spot);

    // Back room.
    case 'br-exit':
      return { kind: 'enter', room: 'store' };
    case 'br-log': {
      const second = started(run, 'locker-note');
      return inspect(spot, {
        paper: {
          kind: 'log',
          heading: 'paper.log',
          rows: [{ text: 'paper.log1' }, { text: 'paper.log2' }, ...(second ? [{ text: 'paper.log3', mark: true } as const] : [])],
          footer: second ? 'paper.logSecond' : 'paper.logRule',
        },
        clues: two ? [] : second ? ['C2', 'O3'] : ['C2'],
      });
    }
    case 'br-locker':
      if (started(run, 'locker-note')) {
        const note = NOTES[two ? 'c2-locker-note' : 'locker-note'];
        return inspect(spot, { lines: ['int.lockerNote'], paper: note.paper, clues: note.clue ? [note.clue] : [] });
      }
      return inspect(spot);
    case 'br-clock':
      return two ? inspect(spot, { lines: ['int2.brClock'] }) : inspect(spot, { clues: ['O2'] });
    case 'br-schedule':
      return inspect(spot, {
        paper: {
          kind: 'schedule',
          heading: 'paper.schedule',
          rows: [
            { text: 'paper.schedule1' },
            { text: 'paper.schedule2' },
            { text: 'paper.schedule3' },
            { text: 'paper.schedule4' },
            { text: 'paper.schedule5', faint: true },
            ...(two ? [{ text: 'paper2.oldList', mark: true } as const] : []),
          ],
          footer: 'paper.scheduleNote',
        },
        ...(two ? { lines: ['int2.schedule'], clues: ['X1'] } : {}),
      });
    default:
      return inspect(spot);
  }
}
