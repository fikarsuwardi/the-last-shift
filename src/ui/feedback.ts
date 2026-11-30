import type { CueId } from '../audio/cues';
import { audio } from '../audio/sound';
import { bridge } from '../bridge';
import type { TextRef } from '../i18n/text';
import { byId, h } from './dom';
import { t } from './text';

/**
 * Short messages just under the HUD (never over the dialogue box at the bottom). Several can show
 * at once, newest last; each fades on its own.
 */
interface Note {
  text: string;
  until: number;
}

let notes: Note[] = [];
let noteTimer = 0;

function renderNotes(): void {
  const el = byId('toast');
  const now = Date.now();
  notes = notes.filter((n) => n.until > now).slice(-3);
  el.replaceChildren(...notes.map((n) => h('div', { class: 'toast-line' }, n.text)));
  el.classList.toggle('show', notes.length > 0);
  const hud = document.getElementById('hud-top');
  const below = hud && !hud.hidden ? hud.getBoundingClientRect().bottom : 0;
  el.style.top = `${Math.round(below + 10)}px`;
  window.clearTimeout(noteTimer);
  if (notes.length) noteTimer = window.setTimeout(renderNotes, Math.max(50, Math.min(...notes.map((n) => n.until)) - now));
}

export function toast(text: string, ms = 2600): void {
  notes.push({ text, until: Date.now() + ms });
  renderNotes();
}

/** Clears every short message at once (a full screen view is opening over them). */
export function clearToasts(): void {
  notes = [];
  renderNotes();
}

/**
 * A caption for a sound cue, like "[Door chime]". Shown always (sound arrives in Milestone 6,
 * and captions keep the game readable on mute and on stream).
 */
export function caption(text: TextRef): void {
  toast(t(text), 2400);
}

/** A sound and its caption together (the caption shows even with sound off). */
export function cue(sound: CueId, text: TextRef): void {
  audio.play(sound);
  caption(text);
}

/** The object name next to the pointer on desktop (the scene sends hover events). */
export function mountHoverLabel(): void {
  const el = byId('hover-label');
  bridge.on('hover', (hover) => {
    if (!hover) {
      el.hidden = true;
      return;
    }
    el.replaceChildren(t(hover.name), hover.seen ? h('em', {}, t('hover.checked')) : '');
    // Keep it on screen near the right edge.
    const flip = hover.x > window.innerWidth - 220;
    el.style.left = `${hover.x}px`;
    el.style.top = `${hover.y}px`;
    el.style.transform = flip ? 'translate(calc(-100% - 14px), -50%)' : '';
    el.hidden = false;
  });
}
