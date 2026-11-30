import type { StoryChoice, StoryLine } from '../story/types';
import { session } from '../systems/session';
import { setBusy } from './busy';
import { h } from './dom';
import { t } from './text';

/**
 * The dialogue box: a speaker name, one short line, then 2 or 3 responses (or tap to continue).
 * Lines type out quickly; a tap finishes the line at once. Streamer Mode and Reduce flashing
 * show lines instantly. Keys: Space or Enter to continue, 1 to 3 to answer. Lines and choices are
 * story data (text keys); each is written in the player's language as it appears.
 */

/** A line: who speaks (left out for narration, shown in italics) and what. */
export type Line = StoryLine;
export type Choice = StoryChoice;

const CHARS_PER_SECOND = 60;

/**
 * A tap is a pointer press plus a click, and the click lands on whatever is under the finger
 * when it arrives. Answers that just appeared, and a dialogue that just opened, ignore clicks for
 * this long, so a tap meant to hurry a line never picks an answer by accident.
 */
const SETTLE_MS = 350;

let active = false;

export function isDialogueOpen(): boolean {
  return active;
}

/** Plays the lines in order; resolves with the chosen id (or null when there were no choices). */
export function say(lines: Line[], choices: Choice[] = []): Promise<string | null> {
  if (active) return Promise.resolve(null);
  active = true;
  setBusy('dialogue', true);
  const openedAt = performance.now();

  return new Promise((resolve) => {
    const speakerEl = h('div', { class: 'dialogue-speaker' });
    const textEl = h('p', { class: 'dialogue-text', 'aria-live': 'polite' });
    const hintEl = h('div', { class: 'dialogue-hint' }, t('dlg.tap'));
    const choicesEl = h('div', { class: 'dialogue-choices' });
    const box = h('div', { class: 'dialogue-box', role: 'dialog', 'aria-label': t('dlg.aria') }, speakerEl, textEl, choicesEl, hintEl);
    const layer = h('div', { class: 'dialogue-layer' }, box);
    document.body.append(layer);

    let index = -1;
    let typing = 0;
    let full = '';
    let shown = 0;
    let lastTick = 0;

    const finish = (result: string | null): void => {
      window.cancelAnimationFrame(typing);
      document.removeEventListener('keydown', onKey, true);
      layer.remove();
      active = false;
      setBusy('dialogue', false);
      resolve(result);
    };

    const typeStep = (now: number): void => {
      if (!lastTick) lastTick = now;
      shown = Math.min(full.length, shown + ((now - lastTick) / 1000) * CHARS_PER_SECOND);
      lastTick = now;
      textEl.textContent = full.slice(0, Math.floor(shown));
      if (shown < full.length) typing = window.requestAnimationFrame(typeStep);
      else lineDone();
    };

    const isTyping = (): boolean => shown < full.length;

    const completeLine = (): void => {
      window.cancelAnimationFrame(typing);
      shown = full.length;
      textEl.textContent = full;
      lineDone();
    };

    let choicesAt = 0;
    /** A click from a mouse or finger (keyboard clicks have detail 0) too soon after `since`. */
    const tooSoon = (event: Event, since: number): boolean => event instanceof MouseEvent && event.detail > 0 && performance.now() - since < SETTLE_MS;

    const lineDone = (): void => {
      const last = index === lines.length - 1;
      if (last && choices.length > 0) {
        hintEl.hidden = true;
        choicesEl.replaceChildren(
          ...choices.map((choice, i) =>
            h('button', {
              type: 'button',
              class: 'button dialogue-choice',
              onclick: (event: Event) => {
                if (!tooSoon(event, choicesAt)) finish(choice.id);
              },
            }, h('span', { class: 'dialogue-key' }, String(i + 1)), t(choice.label)),
          ),
        );
        choicesAt = performance.now();
        choicesEl.querySelector('button')?.focus({ preventScroll: true });
      } else {
        hintEl.hidden = false;
      }
    };

    const next = (): void => {
      index++;
      if (index >= lines.length) {
        finish(null);
        return;
      }
      const line = lines[index];
      speakerEl.textContent = line.speaker ? t(line.speaker) : '';
      speakerEl.hidden = !line.speaker;
      textEl.classList.toggle('narration', !line.speaker);
      choicesEl.replaceChildren();
      hintEl.hidden = true;
      full = t(line.text);
      shown = 0;
      textEl.textContent = '';
      lastTick = 0;
      if (session.calm) completeLine();
      else typing = window.requestAnimationFrame(typeStep);
    };

    const advance = (): void => {
      if (isTyping()) completeLine();
      else if (!(index === lines.length - 1 && choices.length > 0)) next();
    };

    const onKey = (event: KeyboardEvent): void => {
      event.stopPropagation();
      if (event.key === ' ' || event.key === 'Enter') {
        if (document.activeElement instanceof HTMLButtonElement && choicesEl.contains(document.activeElement)) return;
        event.preventDefault();
        advance();
      } else if (/^[1-3]$/.test(event.key) && !isTyping() && index === lines.length - 1) {
        const choice = choices[Number(event.key) - 1];
        if (choice) finish(choice.id);
      }
    };

    // Lines move on with a click, not a press: by the time anything new appears, the tap is over.
    layer.addEventListener('click', (event) => {
      if (event.target instanceof HTMLElement && event.target.closest('.dialogue-choice')) return;
      if (tooSoon(event, openedAt)) return;
      advance();
    });
    document.addEventListener('keydown', onKey, true);
    next();
  });
}
