import { bridge } from '../bridge';
import { CORE_CLUES } from '../config';
import { callState } from '../story/calls';
import { coreFound } from '../story/clues';
import { unreadCount } from '../story/messages';
import type { Lang } from '../i18n/lang';
import { objectiveFor } from '../story/beats';
import { session } from '../systems/session';
import { openCctv } from './cctv';
import { hasNewClues, openClueBoard } from './clueBoard';
import { byId, h, icon } from './dom';
import { toast } from './feedback';
import { openMenu } from './menu';
import { openPhone } from './phone';
import { clockText, t } from './text';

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
/** The language the HUD was built in: a change rebuilds it. */
let builtIn: Lang | null = null;

function navButton(label: string, paths: string[], onClick: () => void, badge?: HTMLElement): HTMLButtonElement {
  return h('button', { type: 'button', class: 'nav-button', onclick: onClick }, h('span', { class: 'nav-icon' }, icon(paths), badge ?? null), label);
}

/** Builds the top HUD and the navigation bar in the current language. */
function build(): void {
  builtIn = session.lang;
  lastTime = '';
  const top = byId('hud-top');
  timeEl = h('div', { class: 'hud-time', 'aria-label': t('hud.time') });
  objectiveEl = h('span', { class: 'hud-objective-text' });
  savedEl = h('span', { class: 'hud-saved', 'aria-hidden': 'true' }, t('hud.saved'));
  cluesEl = h('button', { type: 'button', class: 'hud-clues', 'aria-label': t('hud.cluesAria'), onclick: () => openClueBoard() });
  top.replaceChildren(
    timeEl,
    h('div', { class: 'hud-objective' }, h('span', { class: 'hud-objective-label' }, `${t('hud.objective')} `, savedEl), objectiveEl),
    cluesEl,
    h('button', { type: 'button', class: 'icon-button', 'aria-label': t('hud.menu'), onclick: () => openMenu() }, t('hud.menu')),
  );

  badges = {
    phone: h('span', { class: 'nav-badge', hidden: true }),
    clues: h('span', { class: 'nav-badge dot', hidden: true }),
  };
  nav = {
    counter: navButton(t('nav.counter'), ICONS.counter, () => bridge.emit('focus', { location: 'counter' })),
    cctv: navButton(t('nav.cctv'), ICONS.cctv, () => openCctv()),
    backroom: navButton(t('nav.backroom'), ICONS.backroom, () => bridge.emit('focus', { location: 'backroom' })),
    phone: navButton(t('nav.phone'), ICONS.phone, () => openPhone(), badges.phone),
    clues: navButton(t('nav.clues'), ICONS.clues, () => openClueBoard(), badges.clues),
  };
  byId('hud-nav').replaceChildren(nav.counter, nav.cctv, nav.backroom, nav.phone, nav.clues);
}

/** The top HUD and the navigation bar; they show in the store and the back room. */
export function mountHud(): void {
  build();
  session.onChange(render);
  render();
}

export function showHud(visible: boolean): void {
  byId('hud-top').hidden = !visible;
  byId('hud-nav').hidden = !visible;
}

function render(): void {
  if (builtIn !== session.lang) build();
  const run = session.run;
  if (!run) return;
  const time = clockText(run.clock);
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
  // Worked out from the run, not read from the save: always current and in the player's language.
  objectiveEl.textContent = t(objectiveFor(run));
  cluesEl.replaceChildren(h('b', {}, `${coreFound(run.clues)}/${CORE_CLUES}`), ` ${t('ui.clues')}`);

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
    toast(t('hud.noSave'), 5000);
  }
}
