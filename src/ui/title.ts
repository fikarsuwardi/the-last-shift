import { bridge } from '../bridge';
import { chapterTwoOpen } from '../story/chapter';
import { coreFound, coreTotal } from '../story/clues';
import { ENDINGS } from '../story/endings';
import { endingOf } from '../story/finale';
import { txt } from '../i18n/text';
import type { ChapterId } from '../systems/runState';
import { CHAPTER_ENDINGS } from '../systems/saveData';
import { playersText } from '../playerCount';
import { session } from '../systems/session';
import { h } from './dom';
import { languageSwitch, setLanguage } from './language';
import { ensureNickname } from './nickname';
import { openPanel } from './panels';
import { openSettings } from './settings';
import { clockText, t } from './text';

let screen: HTMLElement | null = null;

function savedAgo(savedAt: number): string {
  const minutes = Math.round((Date.now() - savedAt) / 60000);
  if (minutes < 1) return t('title.savedNow');
  if (minutes < 60) return t(txt('title.savedMin', { n: minutes }));
  const hours = Math.round(minutes / 60);
  if (hours < 48) return t(txt('title.savedHours', { n: hours }));
  return t(txt('title.savedDays', { n: Math.round(hours / 24) }));
}

/** Every way into a run asks for the nickname first, once per device (see src/nickname.ts). */
function startNew(chapter: ChapterId): void {
  ensureNickname(() => confirmNew(chapter));
}

function confirmNew(chapter: ChapterId): void {
  if (!session.savedRun()) {
    bridge.emit('newGame', { chapter });
    return;
  }
  openPanel({
    title: t('title.newAsk'),
    body: [t('title.newText')],
    actions: [
      { label: t('ui.cancel') },
      { label: t('title.newConfirm'), primary: true, onClick: () => bridge.emit('newGame', { chapter }) },
    ],
  });
}

/** "Endings found: 2/4", per chapter (chapter 2 only once it is open). */
function endingsLine(chapter: ChapterId): HTMLElement | null {
  const all = CHAPTER_ENDINGS[chapter];
  const n = all.filter((e) => session.progress.endings.includes(e)).length;
  if (chapter === 1 && n === 0) return null;
  const key = chapter === 1 ? 'title.endings' : 'title.endings2';
  return h('p', { class: 'title-note' }, t(txt(key, { n, total: all.length })));
}

/** The quick language picker in the corner: the title shows again in the language picked. */
function pickLanguage(lang: Parameters<typeof setLanguage>[0]): void {
  if (!setLanguage(lang)) return;
  showTitle();
  screen?.querySelector<HTMLButtonElement>('.lang-option.active')?.focus({ preventScroll: true });
}

function openTitleSettings(): void {
  const before = session.lang;
  openSettings(() => {
    if (screen && session.lang !== before) showTitle();
  });
}

/**
 * Title, tagline, Continue (when there is a save), New Game, Chapter 2 (once any chapter 1 ending
 * is found), Settings, the language picker.
 */
export function showTitle(): void {
  hideTitle();
  const saved = session.savedRun();
  const menu = h('div', { class: 'title-menu' });
  // "Played by 500+ people, 900+ times", each number only from 100 (see playerCount.ts).
  const players = playersText();
  if (saved) {
    // A finished night shows its ending instead of the time.
    const ended = endingOf(saved);
    const where = ended ? t(txt('title.ending', { title: { t: ENDINGS[ended].title } })) : clockText(saved.clock);
    const n = coreFound(saved.clues, saved.chapter);
    const total = coreTotal(saved.chapter);
    const ago = savedAgo(saved.savedAt);
    const line = saved.chapter === 2 ? txt('title.saveLine2', { where, n, total, ago }) : txt('title.saveLine', { where, n, total, ago });
    menu.append(
      h('button', { type: 'button', class: 'button primary', onclick: () => ensureNickname(() => bridge.emit('continueGame')) }, t('title.continue'), h('small', {}, t(line))),
    );
  }
  const two = chapterTwoOpen(session.progress.endings);
  // The new chapter leads until one of its endings is found.
  const twoFirst = two && !saved && !CHAPTER_ENDINGS[2].some((e) => session.progress.endings.includes(e));
  const newGame = h('button', { type: 'button', class: saved || twoFirst ? 'button' : 'button primary', onclick: () => startNew(1) }, t('title.newGame'));
  const chapter2 = two
    ? h(
        'button',
        { type: 'button', class: `button chapter${twoFirst ? ' primary' : ''}`, onclick: () => startNew(2) },
        t('title.chapter2'),
        h('small', {}, t('title.chapter2Note')),
      )
    : null;
  // The primary button comes first.
  menu.append(...(twoFirst && chapter2 ? [chapter2, newGame] : chapter2 ? [newGame, chapter2] : [newGame]));
  menu.append(
    // Settings can change the language: the title follows when the panel closes.
    h('button', { type: 'button', class: 'button', onclick: openTitleSettings }, t('ui.settings')),
  );
  screen = h(
    'div',
    { class: 'title-screen' },
    languageSwitch(pickLanguage, true),
    // The game's name is the same in every language.
    h('h1', {}, 'THE LAST SHIFT'),
    h('p', { class: 'title-tagline' }, t('title.tagline')),
    h('p', { class: 'title-players', hidden: !players }, players),
    menu,
    h('p', { class: 'title-note' }, t('title.note')),
    endingsLine(1),
    two ? endingsLine(2) : null,
  );
  document.body.append(screen);
  (menu.querySelector<HTMLButtonElement>('button.primary') ?? menu.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
}

export function hideTitle(): void {
  screen?.remove();
  screen = null;
}
