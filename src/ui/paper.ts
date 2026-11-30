import type { Paper } from '../story/interactions';
import { h } from './dom';
import { t } from './text';

/** A close-up of something printed or written: paper white, typewriter font, red for what matters. */
export function renderPaper(paper: Paper): HTMLElement {
  return h(
    'div',
    { class: `paper paper-${paper.kind}` },
    h('div', { class: 'paper-heading' }, paper.heading ? t(paper.heading) : ''),
    ...paper.rows.map((row) => h('div', { class: ['paper-row', row.mark ? 'mark' : '', row.faint ? 'faint' : ''].filter(Boolean).join(' ') }, t(row.text))),
    paper.footer ? h('div', { class: 'paper-footer' }, t(paper.footer)) : null,
  );
}
