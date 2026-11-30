import type { TextKey, TextRef } from '../i18n/text';
import type { ClueId } from './clues';

/**
 * Receipts of the night. Fields that are wrong (the anomaly) are listed in `odd` and shown in red.
 * The first one is quoted from the brief: date TOMORROW, 03:07 AM, the note. Words (dates, item
 * names, notes, the line of context) are keys in src/i18n; the time is a clock minute, written the
 * way the player's language writes times.
 */

export type ReceiptField = 'number' | 'date' | 'time' | 'items' | 'total' | 'note';

export interface Receipt {
  id: string;
  /** Printing order (the printer shows the newest). */
  order: number;
  /** Printed here, or handed over by a customer. */
  source: 'printer' | 'handed';
  number: string;
  customer: string;
  date?: TextKey;
  /** Clock minute printed on it (minutes after 11:00 PM). */
  time?: number;
  items: { name: TextKey; price: number }[];
  total: number;
  paid?: TextKey;
  note?: TextKey;
  staff: string;
  odd: ReceiptField[];
  /** A slip with almost nothing on it: just this text, centered. */
  blank?: TextRef[];
  /** One line for the panel, outside the paper: what actually happened. */
  context?: TextKey;
  /** Reading it pins this clue. */
  clue?: ClueId;
}

const STAFF = '0412';

const DANIEL_ITEMS: Receipt['items'] = [
  { name: 'item.bandages', price: 6.4 },
  { name: 'item.flashlight', price: 7.25 },
  { name: 'item.water', price: 1.2 },
];

export const RECEIPTS: Record<string, Receipt> = {
  'daniel-1': {
    id: 'daniel-1',
    order: 1,
    source: 'printer',
    number: '000312',
    customer: '0047',
    date: 'rc.tomorrow',
    time: 247,
    items: DANIEL_ITEMS,
    total: 14.85,
    paid: 'rc.cash',
    note: 'rc.dontLet',
    staff: STAFF,
    odd: ['date', 'time', 'items', 'total', 'note'],
    context: 'rc.ctxDaniel1',
    clue: 'C1',
  },
  'hale-1': {
    id: 'hale-1',
    order: 2,
    source: 'printer',
    number: '000311',
    customer: '0012',
    date: 'rc.14th',
    time: 75,
    items: [
      { name: 'item.catfood', price: 2.1 },
      { name: 'rc.oranges', price: 1.6 },
      { name: 'item.newspaper', price: 1.5 },
    ],
    total: 5.2,
    paid: 'rc.cash',
    staff: STAFF,
    odd: ['number'],
    context: 'rc.ctxHale1',
    clue: 'O1',
  },
  noor: {
    id: 'noor',
    order: 3,
    source: 'printer',
    number: '000313',
    customer: '0088',
    date: 'rc.14th',
    time: 160,
    items: [
      { name: 'item.energy', price: 2.4 },
      { name: 'rc.noodles', price: 1.95 },
    ],
    total: 4.35,
    paid: 'rc.card',
    staff: STAFF,
    odd: [],
  },
  'ray-1': {
    id: 'ray-1',
    order: 4,
    source: 'printer',
    number: '000314',
    customer: '0102',
    date: 'rc.14th',
    time: 210,
    items: [
      { name: 'item.energy', price: 2.4 },
      { name: 'item.energy', price: 2.4 },
    ],
    total: 4.8,
    paid: 'rc.cash',
    staff: STAFF,
    odd: [],
  },
  'blank-307': {
    id: 'blank-307',
    order: 5,
    source: 'printer',
    number: '',
    customer: '',
    items: [],
    total: 0,
    staff: '',
    odd: [],
    blank: [{ raw: '03:07' }],
    context: 'rc.ctxBlank',
  },
  'daniel-2': {
    id: 'daniel-2',
    order: 6,
    source: 'handed',
    number: '000312',
    customer: '0047',
    date: 'rc.tomorrow',
    time: 247,
    items: DANIEL_ITEMS,
    total: 14.85,
    paid: 'rc.cash',
    note: 'rc.dontLet',
    staff: STAFF,
    odd: ['number', 'date', 'time', 'note'],
    context: 'rc.ctxDaniel2',
    clue: 'C4',
  },
  'hale-2': {
    id: 'hale-2',
    order: 7,
    source: 'handed',
    number: '000320',
    customer: '0012',
    date: 'rc.tomorrow',
    time: 260,
    items: [
      { name: 'rc.candles', price: 3 },
      { name: 'rc.flowers', price: 6.5 },
    ],
    total: 9.5,
    paid: 'rc.cash',
    staff: STAFF,
    odd: ['date', 'time'],
    context: 'rc.ctxHale2',
  },
  'last-receipt': {
    id: 'last-receipt',
    order: 8,
    source: 'printer',
    number: '',
    customer: '',
    items: [],
    total: 0,
    staff: '',
    odd: [],
    blank: [{ raw: '03:58' }, 'rc.lastReceipt'],
    context: 'rc.ctxLast',
  },
};

/** Clue to receipt, so the clue board can show the receipt again. */
export function receiptForClue(clue: string): Receipt | undefined {
  return Object.values(RECEIPTS).find((r) => r.clue === clue);
}
