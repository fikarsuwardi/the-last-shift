import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import { advance } from '../play';
import { money } from '../story/items';
import { RECEIPTS, type Receipt, type ReceiptField } from '../story/receipts';
import { readReceipt } from '../story/visits';
import { session } from '../systems/session';
import { clueFound, cluesSince } from './clueNote';
import { h } from './dom';
import { openPanel } from './panels';

/**
 * The receipt view: the paper as printed (store, number, customer, date, time, items, total,
 * payment, note, staff), with what is wrong in red, and one line of context outside the paper.
 * A blank slip shows only the few words printed on it. Reading a receipt pins its clue.
 */

function row(label: string, value: string, odd: boolean): HTMLElement {
  return h('div', { class: `receipt-row${odd ? ' odd' : ''}` }, h('span', {}, label), h('span', {}, value));
}

function header(): HTMLElement[] {
  return [h('div', { class: 'receipt-store' }, 'EVERGREEN 24'), h('div', { class: 'receipt-sub' }, 'OPEN 24 HOURS · EVERY NIGHT'), h('div', { class: 'receipt-rule' })];
}

export function receiptTitle(r: Receipt): string {
  return r.blank ? 'A receipt with nothing on it' : `Receipt ${r.number}`;
}

export function renderReceipt(r: Receipt): HTMLElement {
  if (r.blank) {
    return h(
      'div',
      { class: 'paper receipt blank', role: 'document', 'aria-label': receiptTitle(r) },
      ...header(),
      ...r.blank.map((text) => h('div', { class: 'receipt-blank-line' }, text)),
      h('div', { class: 'receipt-rule' }),
      h('div', { class: 'receipt-barcode', 'aria-hidden': 'true' }),
    );
  }
  const odd = (field: ReceiptField): boolean => r.odd.includes(field);
  return h(
    'div',
    { class: 'paper receipt', role: 'document', 'aria-label': receiptTitle(r) },
    ...header(),
    row('RECEIPT', r.number, odd('number')),
    row('CUSTOMER', r.customer, false),
    row('DATE', r.date, odd('date')),
    row('TIME', r.time, odd('time')),
    h('div', { class: 'receipt-rule' }),
    ...r.items.map((item) => row(item.name, item.price.toFixed(2), odd('items'))),
    h('div', { class: 'receipt-rule' }),
    row('TOTAL', money(r.total), odd('total')),
    row('PAID', r.paid, false),
    r.note ? h('div', { class: `receipt-note${odd('note') ? ' odd' : ''}` }, `NOTE: ${r.note}`) : null,
    row('STAFF', r.staff, false),
    h('div', { class: 'receipt-barcode', 'aria-hidden': 'true' }),
  );
}

export function openReceipt(id: string): void {
  const receipt = RECEIPTS[id];
  const run = session.run;
  if (!receipt || !run) return;
  const firstRead = run.flags[`read-receipt:${id}`] !== true;
  const before = run.clues;
  advance((r) => readReceipt(r, id));
  if (firstRead) bridge.emit('fx', { kind: 'flicker' });
  // Reaction moment: a receipt with a note, or one with almost nothing on it.
  if (firstRead && (receipt.note || receipt.blank)) audio.play('sting');
  openPanel({
    tag: receipt.source === 'handed' ? 'Handed to you' : 'Receipt',
    title: receiptTitle(receipt),
    className: 'receipt-panel',
    body: [receipt.context ? h('p', { class: 'receipt-context' }, receipt.context) : null, renderReceipt(receipt), ...cluesSince(before).map(clueFound)],
  });
}
