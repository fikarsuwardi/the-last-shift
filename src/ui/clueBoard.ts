import { DEBUG } from '../config';
import { clueById, cluesOf, coreFound, coreIdsOf, coreTotal, linkedFound, type ClueId } from '../story/clues';
import { txt } from '../i18n/text';
import { receiptForClue } from '../story/receipts';
import { withClue, withFlag } from '../systems/runState';
import { session } from '../systems/session';
import { h } from './dom';
import { openPanel } from './panels';
import { openReceipt } from './receipt';
import { t } from './text';

/** How many clues the player had when they last opened the board (for the "new" dot). */
export const BOARD_SEEN = 'board-seen';

export function hasNewClues(): boolean {
  const run = session.run;
  if (!run) return false;
  const seen = typeof run.flags[BOARD_SEEN] === 'number' ? (run.flags[BOARD_SEEN] as number) : 0;
  return run.clues.length > seen;
}

/**
 * The clue board (each chapter has its own): nine slots for the core clues (empty ones show only that something is still
 * missing), extra findings below, and a detail area. Picking a clue highlights the found clues it
 * connects to and draws a line to them. Reviewing never asks the player to solve anything.
 */
export function openClueBoard(): void {
  const run = session.run;
  if (!run) return;
  const previouslySeen = typeof run.flags[BOARD_SEEN] === 'number' ? (run.flags[BOARD_SEEN] as number) : 0;
  session.update((r) => withFlag(r, BOARD_SEEN, r.clues.length));
  const found = run.clues;
  const chapter = run.chapter;
  const clues = cluesOf(chapter);
  const isNew = (id: string): boolean => found.indexOf(id) >= previouslySeen;

  const wrap = h('div', { class: 'board-wrap' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'board-lines');
  svg.setAttribute('aria-hidden', 'true');
  const coreGrid = h('div', { class: 'board-grid' });
  const extraFound = clues.filter((c) => !c.core && found.includes(c.id));
  const extraGrid = h('div', { class: 'board-grid' });
  const detail = h('div', { class: 'board-detail', 'aria-live': 'polite' }, t(found.length ? 'board.tapCard' : 'board.empty'));
  const cards = new Map<ClueId, HTMLButtonElement>();

  const card = (id: ClueId): HTMLButtonElement => {
    const clue = clueById(id)!;
    const el = h(
      'button',
      { type: 'button', class: `board-card${clue.core ? '' : ' extra'}`, onclick: () => select(id) },
      h('span', { class: 'board-card-id' }, id),
      h('span', { class: 'board-card-title' }, t(clue.title)),
      isNew(id) ? h('span', { class: 'board-card-new' }, t('board.new')) : null,
    );
    cards.set(id, el);
    return el;
  };

  for (const id of coreIdsOf(chapter)) {
    coreGrid.append(found.includes(id) ? card(id) : h('div', { class: 'board-slot', 'aria-label': t('board.notFound') }, '?'));
  }
  for (const c of extraFound) extraGrid.append(card(c.id));

  const drawLines = (from: ClueId | null, to: ClueId[]): void => {
    svg.replaceChildren();
    if (!from) return;
    const box = wrap.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const center = (el: HTMLElement): [number, number] => {
      const r = el.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
    };
    const a = cards.get(from);
    if (!a) return;
    const [x1, y1] = center(a);
    for (const id of to) {
      const b = cards.get(id);
      if (!b) continue;
      const [x2, y2] = center(b);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      svg.append(line);
    }
  };

  const select = (id: ClueId): void => {
    const clue = clueById(id)!;
    const linked = linkedFound(id, found);
    for (const [cid, el] of cards) {
      el.classList.toggle('selected', cid === id);
      el.classList.toggle('linked', linked.includes(cid));
    }
    detail.replaceChildren(h('strong', {}, t(clue.title)), h('p', {}, t(clue.text)));
    if (linked.length) {
      const list = linked.map((l) => t(clueById(l)!.title)).join(', ');
      detail.append(h('p', { class: 'board-connected' }, t(txt('board.connected', { list }))));
    }
    const receipt = receiptForClue(id, chapter);
    if (receipt) detail.append(h('button', { type: 'button', class: 'button', onclick: () => openReceipt(receipt.id) }, t('board.viewReceipt')));
    drawLines(id, linked);
  };

  wrap.append(svg, coreGrid);
  if (extraFound.length) wrap.append(h('div', { class: 'board-section' }, t('board.extra')), extraGrid);

  const debugUnlock = DEBUG
    ? h('button', {
        type: 'button',
        class: 'button',
        onclick: () => {
          session.update((r) => clues.reduce((acc, c) => withClue(acc, c.id), r));
          openClueBoard();
        },
      }, t('board.debug'))
    : null;

  openPanel({
    tag: t(
      extraFound.length
        ? txt('board.tagExtra', { n: coreFound(found, chapter), total: coreTotal(chapter), extra: extraFound.length })
        : txt('board.tag', { n: coreFound(found, chapter), total: coreTotal(chapter) }),
    ),
    title: t('board.title'),
    className: 'board',
    body: [wrap, detail, debugUnlock],
  });
  window.addEventListener('resize', () => svg.replaceChildren(), { once: true });
}
