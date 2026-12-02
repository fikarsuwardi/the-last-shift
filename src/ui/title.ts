import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { coreFound } from '../story/clues';
import { ENDINGS } from '../story/endings';
import { endingOf } from '../story/finale';
import { txt } from '../i18n/text';
import { ENDING_IDS } from '../systems/saveData';
import { playersText } from '../playerCount';
import { session } from '../systems/session';
import { h } from './dom';
import { languageSwitch, setLanguage } from './language';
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

function startNew(): void {
  if (!session.savedRun()) {
    bridge.emit('newGame');
    return;
  }
  openPanel({
    title: t('title.newAsk'),
    body: [t('title.newText')],
    actions: [
      { label: t('ui.cancel') },
      { label: t('title.newConfirm'), primary: true, onClick: () => bridge.emit('newGame') },
    ],
  });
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

/** Title, tagline, Continue (when there is a save), New Game, Settings, the language picker. */
export function showTitle(): void {
  hideTitle();
  const saved = session.savedRun();
  const menu = h('div', { class: 'title-menu' });
  // "Played by 400+ people", only from 100 players (see playerCount.ts).
  const players = playersText();
  if (saved) {
    // A finished night shows its ending instead of the time.
    const ended = endingOf(saved);
    const where = ended ? t(txt('title.ending', { title: { t: ENDINGS[ended].title } })) : clockText(saved.clock);
    const line = txt('title.saveLine', { where, n: coreFound(saved.clues), total: CORE_CLUES, ago: savedAgo(saved.savedAt) });
    menu.append(
      h('button', { type: 'button', class: 'button primary', onclick: () => bridge.emit('continueGame') }, t('title.continue'), h('small', {}, t(line))),
    );
  }
  const endings = ENDING_IDS.filter((e) => session.progress.endings.includes(e)).length;
  menu.append(
    h('button', { type: 'button', class: saved ? 'button' : 'button primary', onclick: startNew }, t('title.newGame')),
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
    endings > 0 ? h('p', { class: 'title-note' }, t(txt('title.endings', { n: endings, total: ENDING_IDS.length }))) : null,
  );
  document.body.append(screen);
  menu.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
}

export function hideTitle(): void {
  screen?.remove();
  screen = null;
}
