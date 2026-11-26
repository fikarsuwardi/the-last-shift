import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { callState } from '../story/calls';
import { coreFound } from '../story/clues';
import { unreadCount } from '../story/messages';
import { formatClock } from '../systems/clock';
import { session } from '../systems/session';
import { openCctv } from './cctv';
import { hasNewClues, openClueBoard } from './clueBoard';
import { byId, h, icon } from './dom';
import { toast } from './feedback';
import { openMenu } from './menu';
import { openPhone } from './phone';

const ICONS = {
  counter: ['M3 10h18v10H3z', 'M6 10V6h8v4', 'M16 7h3v3'],
  cctv: ['M3 7l13-3 2 6-13 3z', 'M8 12l1 4h4', 'M13 16h6'],
  backroom: ['M6 21V3h12v18', 'M3 21h18', 'M14 12h1'],
  phone: ['M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M11 18h2'],
  clues: ['M4 4h16v16H4z', 'M8 9h3v3H8z', 'M14 13h3v3h-3z', 'M11 11l3 3'],
};

type NavId = 'counter' | 'cctv' | 'backroom' | 'phone' | 'clues';

let timeEl: HTMLElement;
let objectiveEl: HTMLElement;
let cluesEl: HTMLElement;
let savedEl: HTMLElement;
let nav: Record<NavId, HTMLButtonElement>;
let badges: Record<'phone' | 'clues', HTMLElement>;
let savedTimer = 0;
let lastTime = '';
let tickTimer = 0;
let warnedSave = false;

function navButton(label: string, paths: string[], onClick: () => void, badge?: HTMLElement): HTMLButtonElement {
  return h('button', { type: 'button', class: 'nav-button', onclick: onClick }, h('span', { class: 'nav-icon' }, icon(paths), badge ?? null), label);
}

/** Builds the top HUD and the navigation bar once; they show in the store and the back room. */
export function mountHud(): void {
  const top = byId('hud-top');
  timeEl = h('div', { class: 'hud-time', 'aria-label': 'Time' });
  objectiveEl = h('span', { class: 'hud-objective-text' });
  savedEl = h('span', { class: 'hud-saved', 'aria-hidden': 'true' }, 'Saved');
  cluesEl = h('button', { type: 'button', class: 'hud-clues', 'aria-label': 'Clues found, open the clue board', onclick: () => openClueBoard() });
  top.replaceChildren(
    timeEl,
    h('div', { class: 'hud-objective' }, h('span', { class: 'hud-objective-label' }, 'Objective ', savedEl), objectiveEl),
    cluesEl,
    h('button', { type: 'button', class: 'icon-button', 'aria-label': 'Menu', onclick: () => openMenu() }, 'Menu'),
  );

  badges = {
    phone: h('span', { class: 'nav-badge', hidden: true }),
    clues: h('span', { class: 'nav-badge dot', hidden: true }),
  };
  nav = {
    counter: navButton('Counter', ICONS.counter, () => bridge.emit('focus', { location: 'counter' })),
    cctv: navButton('CCTV', ICONS.cctv, () => openCctv()),
    backroom: navButton('Back Room', ICONS.backroom, () => bridge.emit('focus', { location: 'backroom' })),
    phone: navButton('Phone', ICONS.phone, () => openPhone(), badges.phone),
    clues: navButton('Clue Board', ICONS.clues, () => openClueBoard(), badges.clues),
  };
  byId('hud-nav').replaceChildren(nav.counter, nav.cctv, nav.backroom, nav.phone, nav.clues);

  session.onChange(render);
  render();
}

export function showHud(visible: boolean): void {
  byId('hud-top').hidden = !visible;
  byId('hud-nav').hidden = !visible;
}

function render(): void {
  const run = session.run;
  if (!run) return;
  const time = formatClock(run.clock);
  if (time !== timeEl.textContent) {
    // The clock moved: make it visible (it only moves at story beats).
    if (lastTime && time !== lastTime) {
      timeEl.classList.add('tick');
      window.clearTimeout(tickTimer);
      tickTimer = window.setTimeout(() => timeEl.classList.remove('tick'), 1600);
    }
    timeEl.textContent = time;
    lastTime = time;
  }
  objectiveEl.textContent = run.objective;
  cluesEl.replaceChildren(h('b', {}, `${coreFound(run.clues)}/${CORE_CLUES}`), ' clues');

  const active: NavId | null = run.room === 'backroom' ? 'backroom' : run.location === 'counter' ? 'counter' : null;
  for (const [id, button] of Object.entries(nav) as [NavId, HTMLButtonElement][]) button.classList.toggle('active', id === active);
  const call = callState(run);
  const unread = unreadCount(run) + (call === 'ringing' || call === 'missed' ? 1 : 0);
  badges.phone.hidden = unread === 0;
  badges.phone.textContent = String(unread);
  badges.clues.hidden = !hasNewClues();

  if (session.lastSaveOk) {
    savedEl.classList.add('show');
    window.clearTimeout(savedTimer);
    savedTimer = window.setTimeout(() => savedEl.classList.remove('show'), 900);
  } else if (!warnedSave) {
    warnedSave = true;
    toast('This browser is not saving. Progress will be lost when you close the page.', 5000);
  }
}
