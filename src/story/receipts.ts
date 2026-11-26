import type { ClueId } from './clues';

/**
 * Receipts of the night. Fields that are wrong (the anomaly) are listed in `odd` and shown in red.
 * The first one is quoted from the brief: date TOMORROW, 03:07 AM, the note.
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
  date: string;
  time: string;
  items: { name: string; price: number }[];
  total: number;
  paid: string;
  note?: string;
  staff: string;
  odd: ReceiptField[];
  /** A slip with almost nothing on it: just this text, centered. */
  blank?: string[];
  /** One line for the panel, outside the paper: what actually happened. */
  context?: string;
  /** Reading it pins this clue. */
  clue?: ClueId;
}

const STAFF = '0412';

export const RECEIPTS: Record<string, Receipt> = {
  'daniel-1': {
    id: 'daniel-1',
    order: 1,
    source: 'printer',
    number: '000312',
    customer: '0047',
    date: 'TOMORROW',
    time: '03:07 AM',
    items: [
      { name: 'Bandages', price: 6.4 },
      { name: 'Flashlight', price: 7.25 },
      { name: 'Bottled water', price: 1.2 },
    ],
    total: 14.85,
    paid: 'CASH',
    note: 'DO NOT LET HIM LEAVE',
    staff: STAFF,
    odd: ['date', 'time', 'items', 'total', 'note'],
    context: 'He paid $2.95 for mint gum and a hot coffee.',
    clue: 'C1',
  },
  'hale-1': {
    id: 'hale-1',
    order: 2,
    source: 'printer',
    number: '000311',
    customer: '0012',
    date: '14TH',
    time: '12:15 AM',
    items: [
      { name: 'Cat food', price: 2.1 },
      { name: 'Oranges x2', price: 1.6 },
      { name: 'Newspaper', price: 1.5 },
    ],
    total: 5.2,
    paid: 'CASH',
    staff: STAFF,
    odd: ['number'],
    context: 'Mrs. Hale, the usual. The receipt printed before hers was number 000312.',
    clue: 'O1',
  },
  noor: {
    id: 'noor',
    order: 3,
    source: 'printer',
    number: '000313',
    customer: '0088',
    date: '14TH',
    time: '01:40 AM',
    items: [
      { name: 'Energy drink', price: 2.4 },
      { name: 'Noodles, extra spicy', price: 1.95 },
    ],
    total: 4.35,
    paid: 'CARD',
    staff: STAFF,
    odd: [],
  },
  'ray-1': {
    id: 'ray-1',
    order: 4,
    source: 'printer',
    number: '000314',
    customer: '0102',
    date: '14TH',
    time: '02:30 AM',
    items: [
      { name: 'Energy drink', price: 2.4 },
      { name: 'Energy drink', price: 2.4 },
    ],
    total: 4.8,
    paid: 'CASH',
    staff: STAFF,
    odd: [],
  },
  'blank-307': {
    id: 'blank-307',
    order: 5,
    source: 'printer',
    number: '',
    customer: '',
    date: '',
    time: '',
    items: [],
    total: 0,
    paid: '',
    staff: '',
    odd: [],
    blank: ['03:07'],
    context: 'Nobody touched the register. The printer printed this by itself.',
  },
  'daniel-2': {
    id: 'daniel-2',
    order: 6,
    source: 'handed',
    number: '000312',
    customer: '0047',
    date: 'TOMORROW',
    time: '03:07 AM',
    items: [
      { name: 'Bandages', price: 6.4 },
      { name: 'Flashlight', price: 7.25 },
      { name: 'Bottled water', price: 1.2 },
    ],
    total: 14.85,
    paid: 'CASH',
    note: 'DO NOT LET HIM LEAVE',
    staff: STAFF,
    odd: ['number', 'date', 'time', 'note'],
    context: 'He put this on the counter instead of money. It is the same as the one in your pocket: same number, same note.',
    clue: 'C4',
  },
  'hale-2': {
    id: 'hale-2',
    order: 7,
    source: 'handed',
    number: '000320',
    customer: '0012',
    date: 'TOMORROW',
    time: '03:20 AM',
    items: [
      { name: 'Candles x2', price: 3 },
      { name: 'Flowers, white', price: 6.5 },
    ],
    total: 9.5,
    paid: 'CASH',
    staff: STAFF,
    odd: ['date', 'time'],
    context: 'Mrs. Hale found this in her coat pocket an hour ago.',
  },
  'last-receipt': {
    id: 'last-receipt',
    order: 8,
    source: 'printer',
    number: '',
    customer: '',
    date: '',
    time: '',
    items: [],
    total: 0,
    paid: '',
    staff: '',
    odd: [],
    blank: ['03:58', 'LAST RECEIPT'],
    context: 'Every screen in the store flickered while it printed.',
  },
};

/** Clue to receipt, so the clue board can show the receipt again. */
export function receiptForClue(clue: string): Receipt | undefined {
  return Object.values(RECEIPTS).find((r) => r.clue === clue);
}
