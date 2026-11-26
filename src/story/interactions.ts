import { BACKROOM_HOTSPOTS } from '../store/backroom';
import { HOTSPOTS, LOCATIONS, type Hotspot } from '../store/hotspots';
import { formatClock } from '../systems/clock';
import type { RoomId, RunState } from '../systems/runState';
import type { ClueId } from './clues';
import { ITEMS, money } from './items';
import { canStartFinale } from './finale';
import { canStartNext, nextStep } from './night';
import { NOTES } from './notes';
import { COUNTER_CLEAN } from './opening';
import type { StoryLine } from './types';
import { SEATED_LINES } from './visitData';
import { currentVisit, latestReceipt, phaseOf, receiptToRead, seatOf } from './visits';

/**
 * What tapping an object does, given the state of the night. Pure: the UI shows the result and
 * applies actions. Story content goes here (or in the data files), not in the scenes.
 */

export interface PaperRow {
  text: string;
  /** Red: the detail that matters. */
  mark?: boolean;
  /** Pale: crossed out, written small, or empty. */
  faint?: boolean;
}

/** Something written or printed, shown as a paper close-up. */
export interface Paper {
  kind: 'log' | 'schedule' | 'receipt' | 'note';
  heading: string;
  rows: PaperRow[];
  footer?: string;
}

export type ActionId = 'wipe-counter' | 'wait-customer' | 'fetch-item';

export interface InspectAction {
  id: ActionId;
  label: string;
}

export type Interaction =
  | {
      kind: 'inspect';
      tag: string;
      title: string;
      lines: string[];
      /** A close-up list (shelves, fridge). */
      list?: string[];
      paper?: Paper;
      clues?: ClueId[];
      actions?: InspectAction[];
      /** Reading this takes a note off the counter (or out of a locker). */
      note?: string;
    }
  | { kind: 'open'; view: 'phone' | 'cctv' }
  | { kind: 'enter'; room: RoomId }
  /** An item on the counter: scan it. */
  | { kind: 'scan'; item: string; label: string }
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
  return { kind: 'inspect', tag: LOCATIONS[spot.location].label, title: spot.name, lines: [spot.text], ...extra };
}

/** Phases when a customer stands at the counter. */
const AT_COUNTER = ['greet', 'decide', 'fetch', 'scan', 'pay', 'talk'];

const started = (run: RunState, event: string): boolean => run.flags[`started:${event}`] === true;

export function interactionFor(spotId: string, run: RunState): Interaction | null {
  if (spotId.startsWith('item:')) {
    const item = ITEMS[spotId.slice(5)];
    if (!item || phaseOf(run) !== 'scan') return null;
    return { kind: 'scan', item: item.id, label: `${item.name} ${money(item.price)}` };
  }
  if (spotId.startsWith('customer:')) {
    const customer = spotId.slice(9);
    const visit = currentVisit(run);
    if (visit && visit.customer === customer && phaseOf(run)) return { kind: 'talk', lines: visit.waiting };
    if (seatOf(run, customer) !== null && SEATED_LINES[customer]) return { kind: 'talk', lines: SEATED_LINES[customer] };
    return null;
  }
  if (spotId.startsWith('note:')) {
    const note = NOTES[spotId.slice(5)];
    if (!note || run.flags[spotId] !== 'left') return null;
    return { kind: 'inspect', tag: 'Counter', title: note.name, lines: [], paper: note.paper, clues: note.clue ? [note.clue] : [], note: note.id };
  }
  const spot = anyHotspot(spotId);
  if (!spot) return null;
  const phase = phaseOf(run);
  const visit = currentVisit(run);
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
          lines: ['Sticky rings from the evening rush. Mr. Doyle will notice.'],
          actions: [{ id: 'wipe-counter', label: 'Wipe the counter' }],
        });
      }
      if (phase && visit && AT_COUNTER.includes(phase)) return inspect(spot, { lines: [`${visit.name} is waiting at the end of the counter.`] });
      if (canStartNext(run)) {
        const next = nextStep(run)!;
        return inspect(spot, {
          lines: ['Clean. The lights shine in it.', 'The rain fills the quiet. Somewhere a car hisses past on the wet road.'],
          actions: [{ id: 'wait-customer', label: next.waitLabel }],
        });
      }
      if (canStartFinale(run)) {
        return inspect(spot, {
          lines: ['3:45 AM. Thirteen minutes to 3:58.', 'By the window, he is buttoning his jacket.'],
          actions: [{ id: 'wait-customer', label: 'Decide' }],
        });
      }
      return inspect(spot, { lines: ['Clean. The lights shine in it.'] });
    }
    case 'register':
      if (phase === 'pay') return { kind: 'pay' };
      return inspect(spot, { clues: ['C2'] });
    case 'printer': {
      const waiting = receiptToRead(run);
      if (waiting) return { kind: 'receipt', receipt: waiting };
      if (started(run, 'last-receipt') && run.flags['read-receipt:last-receipt'] !== true) return { kind: 'receipt', receipt: 'last-receipt' };
      if (started(run, 'quiet-print') && run.flags['read-receipt:blank-307'] !== true) return { kind: 'receipt', receipt: 'blank-307' };
      if (phase === 'talk' || phase === 'leaving') return inspect(spot, { lines: ['Still printing.'] });
      const latest = latestReceipt(run);
      if (latest) return { kind: 'receipt', receipt: latest };
      return inspect(spot);
    }
    case 'clock':
      return inspect(spot, { lines: [`It says ${formatClock(run.clock)}. Your shift ends at 4:00 AM.`] });
    case 'shelf-snacks':
      if (phase === 'fetch' && visit?.fetch?.from === 'shelf-snacks') {
        return inspect(spot, {
          lines: ['The extra spicy noodles are behind the chicken ones, on the bottom shelf. Someone moved them.'],
          list: ['Chips: salted, chili, seaweed', 'Instant noodles: chicken, beef, extra spicy', 'Chocolate bars and gum', 'Canned coffee'],
          actions: [{ id: 'fetch-item', label: visit.fetch.label }],
        });
      }
      return inspect(spot, {
        list: ['Chips: salted, chili, seaweed', 'Instant noodles: chicken, beef, extra spicy', 'Chocolate bars and gum', 'Canned coffee'],
      });
    case 'shelf-supplies':
      return inspect(spot, {
        list: ['Batteries: AA and AAA', 'Umbrellas: three left', 'First aid: bandages, antiseptic, plasters', 'Flashlights: three on the hook'],
      });
    case 'fridge':
      return inspect(spot, { list: ['Bottled water: two full rows', 'Energy drinks', 'Milk and juice', 'Iced coffee'] });
    case 'storage-door':
      if (run.flags['storage-key'] === true) {
        return inspect(spot, {
          lines: ["Mrs. Hale's brass key turns on the second try. Boxes of old receipt rolls, floor to ceiling."],
          paper: NOTES['storage-roll'].paper,
          clues: ['O4'],
        });
      }
      return inspect(spot);
    case 'windows':
      if (seatOf(run, 'daniel') !== null) return inspect(spot, { lines: ['The man in the blue jacket stands by the glass, watching the crossing. The traffic light blinks yellow for nobody.'] });
      return inspect(spot);

    // Back room.
    case 'br-exit':
      return { kind: 'enter', room: 'store' };
    case 'br-log': {
      const second = started(run, 'locker-note');
      return inspect(spot, {
        paper: {
          kind: 'log',
          heading: 'SHIFT LOG · EVERGREEN 24',
          rows: [
            { text: '13th  NIGHT  PRIYA 0377  IN 10:57 PM  OUT 6:02 AM' },
            { text: '14th  NIGHT  SAM 0412  IN 10:58 PM  OUT' },
            ...(second ? [{ text: '14th  NIGHT  SAM 0412  OUT 3:58 AM', mark: true }] : []),
          ],
          footer: second ? 'The second line is your signature. You have not signed out.' : 'Sign in and out. No exceptions. D.',
        },
        clues: second ? ['C2', 'O3'] : ['C2'],
      });
    }
    case 'br-locker':
      if (started(run, 'locker-note')) {
        const note = NOTES['locker-note'];
        return inspect(spot, { lines: ['Your jacket, your umbrella. And a note taped inside the door.'], paper: note.paper, clues: note.clue ? [note.clue] : [] });
      }
      return inspect(spot);
    case 'br-clock':
      return inspect(spot, { clues: ['O2'] });
    case 'br-schedule':
      return inspect(spot, {
        paper: {
          kind: 'schedule',
          heading: 'NIGHT SHIFTS THIS WEEK',
          rows: [
            { text: 'Mon 11th   PRIYA' },
            { text: 'Tue 12th   PRIYA' },
            { text: 'Wed 13th   PRIYA' },
            { text: 'Thu 14th   SAM' },
            { text: 'Fri 15th', faint: true },
          ],
          footer: 'Swaps go through me. D.',
        },
      });
    default:
      return inspect(spot);
  }
}
