import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { coreFound } from '../story/clues';
import { ENDINGS } from '../story/endings';
import { MVP_ENDINGS, endingOf } from '../story/finale';
import { formatClock } from '../systems/clock';
import { session } from '../systems/session';
import { h } from './dom';
import { openPanel } from './panels';
import { openSettings } from './settings';

let screen: HTMLElement | null = null;

function savedAgo(savedAt: number): string {
  const minutes = Math.round((Date.now() - savedAt) / 60000);
  if (minutes < 1) return 'saved just now';
  if (minutes < 60) return `saved ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `saved ${hours} h ago`;
  return `saved ${Math.round(hours / 24)} days ago`;
}

function startNew(): void {
  if (!session.savedRun()) {
    bridge.emit('newGame');
    return;
  }
  openPanel({
    title: 'Start a new shift?',
    body: ['Your saved night will be replaced. Endings you have found stay unlocked.'],
    actions: [
      { label: 'Cancel' },
      { label: 'Start new shift', primary: true, onClick: () => bridge.emit('newGame') },
    ],
  });
}

/** Title, tagline, Continue (when there is a save), New Game, Settings. */
export function showTitle(): void {
  hideTitle();
  const saved = session.savedRun();
  const menu = h('div', { class: 'title-menu' });
  if (saved) {
    // A finished night shows its ending instead of the time.
    const ended = endingOf(saved);
    const where = ended ? `Ending: ${ENDINGS[ended].title}` : formatClock(saved.clock);
    menu.append(
      h('button', { type: 'button', class: 'button primary', onclick: () => bridge.emit('continueGame') },
        'Continue',
        h('small', {}, `${where} · ${coreFound(saved.clues)}/${CORE_CLUES} clues · ${savedAgo(saved.savedAt)}`),
      ),
    );
  }
  const endings = MVP_ENDINGS.filter((e) => session.progress.endings.includes(e)).length;
  menu.append(
    h('button', { type: 'button', class: saved ? 'button' : 'button primary', onclick: startNew }, 'New Game'),
    h('button', { type: 'button', class: 'button', onclick: () => openSettings() }, 'Settings'),
  );
  screen = h(
    'div',
    { class: 'title-screen' },
    h('h1', {}, 'THE LAST SHIFT'),
    h('p', { class: 'title-tagline' }, 'The receipt was dated tomorrow.'),
    menu,
    h('p', { class: 'title-note' }, 'A night shift mystery. About 30 minutes. Saves on its own.'),
    endings > 0 ? h('p', { class: 'title-note' }, `Endings found: ${endings}/${MVP_ENDINGS.length}`) : null,
  );
  document.body.append(screen);
  menu.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
}

export function hideTitle(): void {
  screen?.remove();
  screen = null;
}
