import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import { chapterTwoOpen } from '../story/chapter';
import { coreFound, coreTotal, extraIdsOf, missedExtras } from '../story/clues';
import { ENDINGS, choiceSummary } from '../story/endings';
import { endingOf, finalChoices } from '../story/finale';
import { txt } from '../i18n/text';
import type { ChapterId } from '../systems/runState';
import { CHAPTER_ENDINGS, type EndingId } from '../systems/saveData';
import { session } from '../systems/session';
import { setBusy } from './busy';
import { openClueBoard } from './clueBoard';
import { h } from './dom';
import { clearToasts } from './feedback';
import { openPanel } from './panels';
import { clockText, t } from './text';

/**
 * Act 3 on screen: the final choice at the door (no timer, the clue board one tap away), and the
 * ending screen at 4:00 AM: title, epilogue, clues, the night's choices, endings found, Replay.
 */

/** The ending each chapter's hint talks about, and the hint. */
const HIDDEN: Record<ChapterId, { ending: EndingId; hint: 'end.hint.secret' | 'end.hint.oranges' }> = {
  1: { ending: 'secret', hint: 'end.hint.secret' },
  2: { ending: 'oranges', hint: 'end.hint.oranges' },
};

/**
 * The final choice (a fourth option on a night with every extra clue). Resolves with the choice
 * id, 'board' when the player wants the clue board first, or null if the panel was replaced by
 * something else.
 */
export function askFinalChoice(): Promise<string | null> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value: string | null): void => {
      if (done) return;
      done = true;
      resolve(value);
    };
    const close = openPanel({
      tag: t('fin.tag'),
      title: t('fin.title'),
      className: 'final-choice',
      dismissible: false,
      body: [t('fin.body1'), t('fin.body2')],
      actions: [
        ...(session.run ? finalChoices(session.run) : []).map((choice) => ({
          label: t(choice.label),
          primary: true,
          keepOpen: true,
          onClick: () => {
            finish(choice.id);
            close();
          },
        })),
        {
          label: t('fin.board'),
          keepOpen: true,
          onClick: () => {
            finish('board');
            openClueBoard();
          },
        },
      ],
      onClose: () => finish(null),
    });
  });
}

let root: HTMLElement | null = null;

/**
 * The run whose ending screen the player just left (Replay or Title). The room fades out before
 * the run changes, so without this the screen would come straight back during the fade.
 */
let closingRun: string | null = null;
session.onChange(() => {
  if (closingRun && session.run?.id !== closingRun) closingRun = null;
});

export function hideEnding(): void {
  if (!root) return;
  root.remove();
  root = null;
  setBusy('ending', false);
}

/** The ending screen for the current run (once its ending has played). */
export function showEnding(): void {
  const run = session.run;
  const id = run ? endingOf(run) : null;
  if (root || !run || !id || run.id === closingRun) return;
  const ending = ENDINGS[id];
  const chapter = run.chapter;
  const found = session.progress.endings;
  const endings = CHAPTER_ENDINGS[chapter];
  const extras = extraIdsOf(chapter);
  const optional = run.clues.filter((clue) => (extras as string[]).includes(clue)).length;
  const foundCount = endings.filter((e) => found.includes(e)).length;
  const missed = missedExtras(run.clues, chapter);
  const hidden = HIDDEN[chapter];
  // After chapter 1, chapter 2 is offered first until one of its endings is found.
  const offerTwo = chapter === 1 && chapterTwoOpen(found);
  const twoFirst = offerTwo && !CHAPTER_ENDINGS[2].some((e) => found.includes(e));

  const replay = h('button', { type: 'button', class: twoFirst ? 'button' : 'button primary', onclick: () => leave('newGame', chapter) }, t('end.replay'));
  const two = offerTwo
    ? h('button', { type: 'button', class: twoFirst ? 'button primary' : 'button', onclick: () => leave('newGame', 2) }, t('end.chapter2'))
    : null;
  root = h(
    'div',
    { class: 'ending', role: 'dialog', 'aria-label': t(txt('end.aria', { title: { t: ending.title } })) },
    h(
      'div',
      { class: 'ending-card' },
      h('span', { class: 'ending-time' }, clockText(run.clock)),
      h('h1', {}, t(ending.title)),
      h('p', { class: 'ending-tagline' }, t(ending.tagline)),
      h('div', { class: 'ending-epilogue' }, ...ending.epilogue(run).map((line) => h('p', {}, t(line)))),
      h(
        'div',
        { class: 'ending-stats' },
        h('span', {}, h('b', {}, `${coreFound(run.clues, chapter)}/${coreTotal(chapter)}`), ` ${t('end.clues')}`),
        h('span', {}, h('b', {}, `${optional}/${extras.length}`), ` ${t('end.extra')}`),
        h('span', {}, h('b', {}, `${foundCount}/${endings.length}`), ` ${t('end.found')}`),
      ),
      h('h2', {}, t('end.night')),
      h(
        'ul',
        { class: 'ending-choices' },
        ...choiceSummary(run).map((row) => h('li', {}, h('strong', {}, t(row.label)), h('span', {}, row.text.map((k) => t(k)).join(' ')))),
      ),
      h(
        'div',
        { class: 'ending-found', 'aria-label': t('end.foundAria') },
        ...endings.map((e) => h('span', { class: `ending-chip${found.includes(e) ? ' found' : ''}${e === id ? ' current' : ''}` }, found.includes(e) ? t(ENDINGS[e].title) : t('end.unknown'))),
      ),
      // Until the chapter's hidden ending is found, say plainly what it takes and where the
      // extra clues missed tonight are (no pixel hunting in the dark).
      found.includes(hidden.ending) ? null : h('p', { class: 'ending-hint' }, t(hidden.hint)),
      found.includes(hidden.ending) || !missed.length
        ? null
        : h('div', { class: 'ending-missed' }, h('span', {}, t('end.missed')), h('ul', {}, ...missed.map((key) => h('li', {}, t(key))))),
      h(
        'div',
        { class: 'ending-actions' },
        twoFirst ? two : replay,
        twoFirst ? replay : two,
        h('button', { type: 'button', class: 'button', onclick: () => leave('quitToTitle', chapter) }, t('end.toTitle')),
      ),
    ),
  );
  clearToasts();
  audio.setAmbience('quiet');
  audio.play(`ending-${id}`);
  document.body.append(root);
  setBusy('ending', true);
  (twoFirst && two ? two : replay).focus({ preventScroll: true });
}

function leave(to: 'newGame' | 'quitToTitle', chapter: ChapterId): void {
  closingRun = session.run?.id ?? null;
  hideEnding();
  if (to === 'newGame') bridge.emit('newGame', { chapter });
  else bridge.emit('quitToTitle');
}
