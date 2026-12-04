import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import { STORE_NAME } from '../config';
import { formatAmount, formatMoney, txt } from '../i18n/text';
import { advance } from '../play';
import { RECEIPTS, type Receipt, type ReceiptField } from '../story/receipts';
import { readReceipt } from '../story/visits';
import { session } from '../systems/session';
import { clueFound, cluesSince } from './clueNote';
import { h } from './dom';
import { openPanel } from './panels';
import { clockText, t } from './text';

/**
 * The receipt view: the paper as printed (store, number, customer, date, time, items, total,
 * payment, note, staff), with what is wrong in red, and one line of context outside the paper.
 * A blank slip shows only the few words printed on it. Reading a receipt pins its clue.
 */

function row(label: string, value: string, odd: boolean): HTMLElement {
  return h('div', { class: `receipt-row${odd ? ' odd' : ''}` }, h('span', {}, label), h('span', {}, value));
}

function header(r: Receipt): HTMLElement[] {
  return [
    h('div', { class: 'receipt-store' }, r.store ? t(r.store) : STORE_NAME),
    h('div', { class: 'receipt-sub' }, t(r.store ? 'rc2.pharmacySub' : 'rc.sub')),
    h('div', { class: 'receipt-rule' }),
  ];
}

export function receiptTitle(r: Receipt): string {
  return r.blank ? t('rc.blankTitle') : t(txt('rc.title', { number: r.number }));
}

export function renderReceipt(r: Receipt): HTMLElement {
  if (r.blank) {
    return h(
      'div',
      { class: 'paper receipt blank', role: 'document', 'aria-label': receiptTitle(r) },
      ...header(r),
      ...r.blank.map((text) => h('div', { class: 'receipt-blank-line' }, t(text))),
      h('div', { class: 'receipt-rule' }),
      h('div', { class: 'receipt-barcode', 'aria-hidden': 'true' }),
    );
  }
  const odd = (field: ReceiptField): boolean => r.odd.includes(field);
  const lang = session.lang;
  return h(
    'div',
    { class: `paper receipt${r.aged ? ' aged' : ''}`, role: 'document', 'aria-label': receiptTitle(r) },
    ...header(r),
    row(t('rc.number'), r.number, odd('number')),
    row(t('rc.customer'), r.customer, false),
    row(t('rc.date'), r.date ? t(r.date) : '', odd('date')),
    row(t('rc.time'), r.time === undefined ? '' : clockText(r.time), odd('time')),
    h('div', { class: 'receipt-rule' }),
    ...r.items.map((item) => row(t(item.name), formatAmount(item.price, lang), odd('items'))),
    h('div', { class: 'receipt-rule' }),
    row(t('rc.total'), formatMoney(r.total, lang), odd('total')),
    row(t('rc.paid'), r.paid ? t(r.paid) : '', false),
    r.note ? h('div', { class: `receipt-note${odd('note') ? ' odd' : ''}` }, t(txt('rc.note', { note: { t: r.note } }))) : null,
    row(t('rc.staff'), r.staff, odd('staff')),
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
    tag: t(receipt.source === 'handed' ? 'rc.handed' : 'rc.tag'),
    title: receiptTitle(receipt),
    className: 'receipt-panel',
    body: [receipt.context ? h('p', { class: 'receipt-context' }, t(receipt.context)) : null, renderReceipt(receipt), ...cluesSince(before).map(clueFound)],
  });
}
