import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { CLUES, coreFound, missedExtras } from '../story/clues';
import { ENDINGS, choiceSummary } from '../story/endings';
import { endingOf, finalChoices } from '../story/finale';
import { txt } from '../i18n/text';
import { ENDING_IDS } from '../systems/saveData';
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

const OPTIONAL_CLUES = CLUES.filter((c) => !c.core).length;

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
  const found = session.progress.endings;
  const optional = run.clues.filter((clue) => CLUES.some((c) => c.id === clue && !c.core)).length;
  const foundCount = ENDING_IDS.filter((e) => found.includes(e)).length;
  const missed = missedExtras(run.clues);

  const replay = h('button', { type: 'button', class: 'button primary', onclick: () => leave('newGame') }, t('end.replay'));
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
        h('span', {}, h('b', {}, `${coreFound(run.clues)}/${CORE_CLUES}`), ` ${t('end.clues')}`),
        h('span', {}, h('b', {}, `${optional}/${OPTIONAL_CLUES}`), ` ${t('end.extra')}`),
        h('span', {}, h('b', {}, `${foundCount}/${ENDING_IDS.length}`), ` ${t('end.found')}`),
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
        ...ENDING_IDS.map((e) => h('span', { class: `ending-chip${found.includes(e) ? ' found' : ''}${e === id ? ' current' : ''}` }, found.includes(e) ? t(ENDINGS[e].title) : t('end.unknown'))),
      ),
      // Until the secret ending is found, say plainly what it takes and where the extra clues
      // missed tonight are (no pixel hunting in the dark).
      found.includes('secret') ? null : h('p', { class: 'ending-hint' }, t('end.hint.secret')),
      found.includes('secret') || !missed.length
        ? null
        : h('div', { class: 'ending-missed' }, h('span', {}, t('end.missed')), h('ul', {}, ...missed.map((key) => h('li', {}, t(key))))),
      h('div', { class: 'ending-actions' }, replay, h('button', { type: 'button', class: 'button', onclick: () => leave('quitToTitle') }, t('end.toTitle'))),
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
