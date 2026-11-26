import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { CLUES, coreFound } from '../story/clues';
import { ENDINGS, choiceSummary } from '../story/endings';
import { FINAL_CHOICES, MVP_ENDINGS, endingOf } from '../story/finale';
import { formatClock } from '../systems/clock';
import { session } from '../systems/session';
import { setBusy } from './busy';
import { openClueBoard } from './clueBoard';
import { h } from './dom';
import { clearToasts } from './feedback';
import { openPanel } from './panels';

/**
 * Act 3 on screen: the final choice at the door (no timer, the clue board one tap away), and the
 * ending screen at 4:00 AM: title, epilogue, clues, the night's choices, endings found, Replay.
 */

const OPTIONAL_CLUES = CLUES.filter((c) => !c.core).length;

/**
 * The final choice. Resolves with the choice id, 'board' when the player wants the clue board
 * first, or null if the panel was replaced by something else.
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
      tag: '3:50 AM',
      title: 'He is at the door',
      className: 'final-choice',
      dismissible: false,
      body: ["His hand is on the door. The rain is easing.", 'The last receipt says 03:58. It is 3:50.'],
      actions: [
        ...FINAL_CHOICES.map((choice) => ({
          label: choice.label,
          primary: true,
          keepOpen: true,
          onClick: () => {
            finish(choice.id);
            close();
          },
        })),
        {
          label: 'Look at the clue board first',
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
  const found = session.progress.endings;
  const optional = run.clues.filter((clue) => CLUES.some((c) => c.id === clue && !c.core)).length;
  const foundCount = MVP_ENDINGS.filter((e) => found.includes(e)).length;

  const replay = h('button', { type: 'button', class: 'button primary', onclick: () => leave('newGame') }, 'Replay');
  root = h(
    'div',
    { class: 'ending', role: 'dialog', 'aria-label': `Ending: ${ending.title}` },
    h(
      'div',
      { class: 'ending-card' },
      h('span', { class: 'ending-time' }, formatClock(run.clock)),
      h('h1', {}, ending.title),
      h('p', { class: 'ending-tagline' }, ending.tagline),
      h('div', { class: 'ending-epilogue' }, ...ending.epilogue(run).map((line) => h('p', {}, line))),
      h(
        'div',
        { class: 'ending-stats' },
        h('span', {}, h('b', {}, `${coreFound(run.clues)}/${CORE_CLUES}`), ' clues'),
        h('span', {}, h('b', {}, `${optional}/${OPTIONAL_CLUES}`), ' extra clues'),
        h('span', {}, h('b', {}, `${foundCount}/${MVP_ENDINGS.length}`), ' endings found'),
      ),
      h('h2', {}, 'Your night'),
      h('ul', { class: 'ending-choices' }, ...choiceSummary(run).map((row) => h('li', {}, h('strong', {}, row.label), h('span', {}, row.text)))),
      h(
        'div',
        { class: 'ending-found', 'aria-label': 'Endings found' },
        ...MVP_ENDINGS.map((e) => h('span', { class: `ending-chip${found.includes(e) ? ' found' : ''}${e === id ? ' current' : ''}` }, found.includes(e) ? ENDINGS[e].title : '???')),
      ),
      h('div', { class: 'ending-actions' }, replay, h('button', { type: 'button', class: 'button', onclick: () => leave('quitToTitle') }, 'Title')),
    ),
  );
  clearToasts();
  audio.setAmbience('quiet');
  audio.play(`ending-${id}`);
  document.body.append(root);
  setBusy('ending', true);
  replay.focus({ preventScroll: true });
}

function leave(to: 'newGame' | 'quitToTitle'): void {
  closingRun = session.run?.id ?? null;
  hideEnding();
  bridge.emit(to);
}
